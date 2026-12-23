import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { type Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import {
  RadioGroupComponent,
  type RadioOption,
} from '@shared/components/form-controls/radio-group/radio-group.component';
import { TextareaComponent } from '@shared/components/form-controls/textarea/textarea.component';
import { SubmissionStepper } from '@shared/components/indicators/submission-stepper/submission-stepper';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { StateCard, type StateCardVariant } from '@shared/components/state-card';
import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';
import { formatFileSize } from '@shared/utils/file-size';

import {
  bookletErrorMessage,
  isBookletConflictError,
  isBookletForbiddenError,
  isBookletNotFoundError,
  isMissingLeaderError,
} from './booklet.errors';
import {
  type BookletDto,
  type FileObservationInput,
  type ReviewAssignmentDto,
  type ReviewResult,
  type SubmissionDto,
  isBookletClosed,
} from './booklet.models';
import { ModuleCheckSummary } from './components/module-check-summary/module-check-summary';
import { SubmissionHistory } from './components/submission-history/submission-history';
import { BookletService } from './services/booklet.service';
import { ReviewService } from './services/review.service';
import { SubmissionService } from './services/submission.service';
import { injectSubmissionDownload } from './submission-download';
import { SUBMISSION_FILE_KIND_LABELS, submissionTitle } from './submission-guide';
import type { CanLeaveReview } from './unsaved-review.guard';

const MAX_OBSERVATION_LENGTH = 4000;

/** Envío cargado con su cuadernillo y las demás versiones. */
interface ReadyContext {
  readonly kind: 'ready';
  readonly assignment: ReviewAssignmentDto;
  readonly booklet: BookletDto;
  readonly submission: SubmissionDto;
  readonly previousSubmissions: readonly SubmissionDto[];
}

/** Contexto resuelto para la pantalla de revisión a partir de las asignaciones del revisor. */
type ReviewContext =
  | ReadyContext
  | {
      readonly kind: 'assignment-pending';
      readonly assignment: ReviewAssignmentDto;
    }
  | {
      readonly kind: 'forbidden';
      readonly message: string;
    }
  | {
      readonly kind: 'not-found';
    };

/** Error de carga listo para pintar. */
interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly retryable: boolean;
}

const INVALID_SUBMISSION: LoadFailure = {
  title: 'No encontramos este envío',
  message: 'Revisa el enlace o vuelve a tu bandeja de revisiones.',
  variant: 'info',
  retryable: false,
};

function parsePositiveId(raw: string | undefined): number | null {
  if (!raw) {
    return null;
  }
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : null;
}

function pickDirectAssignment(
  assignments: readonly ReviewAssignmentDto[],
  submissionId: number,
): ReviewAssignmentDto | null {
  const matching = assignments.filter((item) => item.pendingSubmissionId === submissionId);
  if (matching.length === 0) {
    return null;
  }
  return (
    matching.find((item) => item.status === 'ACCEPTED') ??
    matching.find((item) => item.status === 'PENDING') ??
    matching[0]!
  );
}

/** Contexto tras guardar la revisión: el envío que devolvió la API en el cuadernillo ya cargado. */
function withReviewed(ready: ReadyContext, reviewed: SubmissionDto): ReadyContext {
  const { number, version, status } = reviewed;
  return {
    ...ready,
    assignment: { ...ready.assignment, pendingSubmissionId: null },
    submission: reviewed,
    booklet: {
      ...ready.booklet,
      submissions: ready.booklet.submissions.map((item) =>
        item.number === number && item.version === version ? { ...item, status } : item,
      ),
    },
  };
}

function submitErrorMessage(error: unknown): string {
  if (isBookletForbiddenError(error)) {
    return bookletErrorMessage(error, 'Ya no eres el revisor asignado de este cuadernillo.');
  }
  return bookletErrorMessage(
    error,
    isBookletConflictError(error)
      ? 'Este envío ya fue revisado o tu asignación aún no fue aceptada.'
      : 'No se pudo registrar la revisión. Inténtalo de nuevo.',
  );
}

function toLoadFailure(error: unknown): LoadFailure {
  return isMissingLeaderError(error)
    ? {
        title: 'Tu cuenta no tiene un dirigente asociado',
        message: 'Pide a la Secretaría Distrital que vincule tu cuenta con tu registro de dirigente.',
        variant: 'info',
        retryable: false,
      }
    : {
        title: 'No se pudo cargar la revisión',
        message: bookletErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
        variant: 'danger',
        retryable: true,
      };
}

/**
 * Pantalla de revisión del revisor (`/formacion/revisiones/:submissionId`): permite descargar los
 * archivos del envío, escribir observaciones por archivo y registrar el resultado (`OBSERVED` o
 * `APPROVED`). En el primer envío solo se permite `OBSERVED`, y `OBSERVED` exige al menos una
 * observación. En el tercero muestra los módulos presentados y si cumplen el requisito. Avisa antes
 * de salir si hay texto sin guardar.
 */
@Component({
  selector: 'app-submission-review-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    ButtonComponent,
    DialogComponent,
    DscDatePipe,
    ModuleCheckSummary,
    RadioGroupComponent,
    RouterLink,
    SkeletonComponent,
    StateCard,
    StatusBadge,
    SubmissionHistory,
    SubmissionStepper,
    TextareaComponent,
  ],
  host: {
    '(window:beforeunload)': 'onBeforeUnload($event)',
  },
  templateUrl: './submission-review-page.html',
})
export class SubmissionReviewPage implements CanLeaveReview {
  /** Identificador del envío, desde la ruta `:submissionId`. */
  readonly submissionId = input<string>();

  protected readonly isBookletClosed = isBookletClosed;

  private readonly reviews = inject(ReviewService);
  private readonly booklets = inject(BookletService);
  private readonly submissions = inject(SubmissionService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly parsedId = computed(() => parsePositiveId(this.submissionId()));

  protected readonly resource = refreshableResource({
    params: () => this.parsedId() ?? undefined,
    stream: ({ params: id }) => this.resolveContext(id),
  });

  protected readonly context = computed<ReviewContext | null>(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  protected readonly readyContext = computed(() => {
    const ctx = this.context();
    return ctx?.kind === 'ready' ? ctx : null;
  });

  /** El sistema solo avisa al asesor si su vínculo está aceptado; al dirigente, siempre. */
  protected readonly notifiesAdvisor = computed(
    () => this.readyContext()?.booklet.advisory?.status === 'ACCEPTED',
  );

  protected readonly pendingAssignment = computed(() => {
    const ctx = this.context();
    return ctx?.kind === 'assignment-pending' ? ctx.assignment : null;
  });

  /** Mensaje de bloqueo cuando el servidor responde 403 al enviar la revisión. */
  protected readonly submitForbiddenMessage = linkedSignal<number | null, string | null>({
    source: this.parsedId,
    computation: () => null,
  });

  protected readonly forbiddenMessage = computed<string | null>(() => {
    const fromSubmit = this.submitForbiddenMessage();
    if (fromSubmit !== null) {
      return fromSubmit;
    }
    const ctx = this.context();
    return ctx?.kind === 'forbidden' ? ctx.message : null;
  });

  protected readonly failure = computed<LoadFailure | null>(() => {
    if (this.parsedId() === null || this.context()?.kind === 'not-found') {
      return INVALID_SUBMISSION;
    }
    const error = this.resource.error();
    return error ? toLoadFailure(error) : null;
  });

  /** Como `computed`, no cambia al actualizar el mismo envío: el texto escrito se conserva. */
  private readonly loadedSubmissionId = computed(() => this.readyContext()?.submission.id);

  /** Texto de observación por `SubmissionFileDto.id`; se reinicia si cambia el envío cargado. */
  protected readonly observationsByFileId = linkedSignal<
    number | undefined,
    Readonly<Record<number, string>>
  >({
    source: this.loadedSubmissionId,
    computation: () => ({}),
  });

  /** Resultado elegido en envíos 2 o 3; se reinicia si cambia el envío cargado. */
  protected readonly selectedResult = linkedSignal<number | undefined, ReviewResult | ''>({
    source: this.loadedSubmissionId,
    computation: () => '',
  });

  private readonly attempted = linkedSignal<number | undefined, boolean>({
    source: this.loadedSubmissionId,
    computation: () => false,
  });

  /** Confirmación abierta; se cierra si cambia el envío de la ruta. */
  protected readonly confirmingSubmit = linkedSignal<number | null, boolean>({
    source: this.parsedId,
    computation: () => false,
  });

  /** Se está guardando la revisión del envío de la ruta. */
  protected readonly submitting = linkedSignal<number | null, boolean>({
    source: this.parsedId,
    computation: () => false,
  });
  protected readonly submitError = linkedSignal<number | undefined, string>({
    source: this.loadedSubmissionId,
    computation: () => '',
  });
  protected readonly download = injectSubmissionDownload(this.parsedId);

  /** Diálogo de confirmación cuando el revisor intenta salir con observaciones sin guardar. */
  protected readonly leaveDialogOpen = signal(false);
  private leaveResolver: ((allow: boolean) => void) | null = null;

  protected readonly maxObservationLength = MAX_OBSERVATION_LENGTH;
  protected readonly kindLabels = SUBMISSION_FILE_KIND_LABELS;
  protected readonly title = submissionTitle;
  protected readonly formatSize = formatFileSize;

  protected readonly isFirstSubmission = computed(
    () => this.readyContext()?.submission.number === 1,
  );

  protected readonly isEditable = computed(
    () =>
      this.submitForbiddenMessage() === null &&
      this.readyContext()?.submission.status === 'UNDER_REVIEW',
  );

  protected readonly effectiveResult = computed<ReviewResult | null>(() => {
    const submission = this.readyContext()?.submission;
    if (!submission) {
      return null;
    }
    if (submission.number === 1) {
      return 'OBSERVED';
    }
    const chosen = this.selectedResult();
    return chosen === 'OBSERVED' || chosen === 'APPROVED' ? chosen : null;
  });

  protected readonly resultOptions = computed<RadioOption[]>(() => {
    const number = this.readyContext()?.submission.number ?? 2;
    return [
      {
        value: 'OBSERVED',
        label: 'Observado',
        description: 'El Asesor Personal de Formación deberá corregir y reenviar este envío.',
      },
      {
        value: 'APPROVED',
        label: 'Aprobado',
        description:
          number === 2
            ? 'Habilita el tercer envío del cuadernillo.'
            : 'Pasa a confirmación del Responsable de Formación Distrital.',
      },
    ];
  });

  protected readonly nonEmptyObservations = computed<readonly FileObservationInput[]>(() => {
    const files = this.readyContext()?.submission.files ?? [];
    const values = this.observationsByFileId();
    const list: FileObservationInput[] = [];
    for (const file of files) {
      const text = (values[file.id] ?? '').trim();
      if (text.length > 0) {
        list.push({ submissionFileId: file.id, text });
      }
    }
    return list;
  });

  protected readonly hasExcessiveObservation = computed(() => {
    const values = this.observationsByFileId();
    return Object.values(values).some((text) => text.length > MAX_OBSERVATION_LENGTH);
  });

  protected readonly hasUnsavedChanges = computed(
    () => this.isEditable() && this.nonEmptyObservations().length > 0,
  );

  protected readonly resultError = computed(() =>
    this.attempted() && !this.isFirstSubmission() && this.effectiveResult() === null
      ? 'Elige un resultado para terminar la revisión.'
      : '',
  );

  protected readonly observationsError = computed(() => {
    if (!this.attempted()) {
      return '';
    }
    if (this.hasExcessiveObservation()) {
      return `Cada observación puede tener como máximo ${MAX_OBSERVATION_LENGTH} caracteres.`;
    }
    if (this.effectiveResult() === 'OBSERVED' && this.nonEmptyObservations().length === 0) {
      return 'Para marcar el envío como Observado debes escribir al menos una observación.';
    }
    return '';
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.leaveResolver) {
        const resolve = this.leaveResolver;
        this.leaveResolver = null;
        resolve(false);
      }
    });
  }

  /**
   * Decide si el usuario puede abandonar la ruta actual sin perder observaciones escritas; mientras
   * se guarda la revisión no puede. Invocado por {@link unsavedReviewGuard}.
   */
  canLeave(): boolean | Promise<boolean> {
    if (this.submitting()) {
      this.toasts.info('Espera a que termine de guardarse la revisión.');
      return false;
    }
    if (!this.hasUnsavedChanges()) {
      return true;
    }
    if (this.leaveResolver) {
      this.leaveResolver(false);
      this.leaveResolver = null;
    }
    this.leaveDialogOpen.set(true);
    return new Promise<boolean>((resolve) => {
      this.leaveResolver = resolve;
    });
  }

  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.submitting() || this.hasUnsavedChanges()) {
      event.preventDefault();
    }
  }

  protected resolveLeave(allow: boolean): void {
    this.leaveDialogOpen.set(false);
    const resolve = this.leaveResolver;
    this.leaveResolver = null;
    resolve?.(allow);
  }

  protected reload(): void {
    this.submitForbiddenMessage.set(null);
    this.resource.reload();
  }

  protected observationOf(fileId: number): string {
    return this.observationsByFileId()[fileId] ?? '';
  }

  protected setObservation(fileId: number, value: string): void {
    this.observationsByFileId.update((current) => ({ ...current, [fileId]: value }));
  }

  protected setResult(value: string): void {
    if (value === 'OBSERVED' || value === 'APPROVED' || value === '') {
      this.selectedResult.set(value);
    }
  }

  protected requestSubmit(): void {
    if (this.submitting()) {
      return;
    }
    this.attempted.set(true);
    this.submitError.set('');
    if (this.canSubmit()) {
      this.confirmingSubmit.set(true);
    }
  }

  protected closeConfirmDialog(): void {
    if (!this.submitting()) {
      this.confirmingSubmit.set(false);
    }
  }

  protected confirmSubmit(): void {
    if (this.submitting()) {
      return;
    }
    const ready = this.readyContext();
    const result = this.effectiveResult();
    if (!ready || !result || !this.confirmingSubmit() || !this.canSubmit()) {
      this.confirmingSubmit.set(false);
      return;
    }
    const { id } = ready.submission;
    const notified = this.notifiesAdvisor()
      ? 'al Asesor Personal de Formación y al dirigente'
      : 'al dirigente';
    // Una respuesta tardía no debe tocar el texto ni el estado de otra revisión.
    const isCurrent = () => this.parsedId() === id;
    this.submitting.set(true);
    this.submitError.set('');
    this.reviews
      .submitReview(id, { result, observations: this.nonEmptyObservations() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (reviewed) => {
          const outcome = result === 'APPROVED' ? 'aprobado' : 'observado';
          this.toasts.success(
            `Revisión registrada como ${outcome}. Se notificó ${notified}.`,
          );
          if (isCurrent()) {
            this.closeSubmission();
            this.discardObservations();
            this.resource.set(withReviewed(ready, reviewed));
          }
        },
        error: (error: unknown) => {
          const message = submitErrorMessage(error);
          this.toasts.error(message);
          if (!isCurrent()) {
            return;
          }
          this.closeSubmission();
          if (isBookletForbiddenError(error)) {
            this.submitForbiddenMessage.set(message);
          } else if (isBookletConflictError(error)) {
            this.discardObservations();
            this.resource.reload();
          } else {
            this.submitError.set(message);
          }
        },
      });
  }

  /** Los datos mostrados están vigentes y cumplen las reglas del resultado. */
  private canSubmit(): boolean {
    return (
      !this.resource.isLoading() &&
      this.isEditable() &&
      !this.resultError() &&
      !this.observationsError()
    );
  }

  private closeSubmission(): void {
    this.submitting.set(false);
    this.confirmingSubmit.set(false);
  }

  private discardObservations(): void {
    this.observationsByFileId.set({});
    this.attempted.set(false);
  }

  private resolveContext(submissionId: number): Observable<ReviewContext> {
    return this.reviews.getMyAssignments().pipe(
      switchMap((assignments) => {
        const direct = pickDirectAssignment(assignments, submissionId);
        if (direct) {
          if (direct.status === 'PENDING') {
            return of<ReviewContext>({ kind: 'assignment-pending', assignment: direct });
          }
          if (direct.status !== 'ACCEPTED') {
            return of<ReviewContext>({
              kind: 'forbidden',
              message: 'Ya no eres el revisor asignado de este cuadernillo.',
            });
          }
          return this.loadAcceptedBooklet(direct, submissionId);
        }
        return this.findSubmissionInAcceptedAssignments(assignments, submissionId);
      }),
    );
  }

  private loadAcceptedBooklet(
    assignment: ReviewAssignmentDto,
    submissionId: number,
  ): Observable<ReviewContext> {
    return forkJoin({
      booklet: this.booklets.getBooklet(assignment.booklet.id),
      submissions: this.submissions.getSubmissions(assignment.booklet.id),
    }).pipe(
      map(({ booklet, submissions }): ReviewContext => {
        const submission = submissions.find((item) => item.id === submissionId);
        if (!submission) {
          return { kind: 'not-found' };
        }
        return {
          kind: 'ready',
          assignment,
          booklet,
          submission,
          previousSubmissions: submissions.filter((item) => item.id !== submissionId),
        };
      }),
      catchError((error: unknown) =>
        isBookletForbiddenError(error)
          ? of<ReviewContext>({
              kind: 'forbidden',
              message: bookletErrorMessage(
                error,
                'Ya no eres el revisor asignado de este cuadernillo.',
              ),
            })
          : throwError(() => error),
      ),
    );
  }

  private findSubmissionInAcceptedAssignments(
    assignments: readonly ReviewAssignmentDto[],
    submissionId: number,
  ): Observable<ReviewContext> {
    const acceptedByBooklet = new Map<number, ReviewAssignmentDto>();
    for (const assignment of assignments) {
      if (assignment.status === 'ACCEPTED' && !acceptedByBooklet.has(assignment.booklet.id)) {
        acceptedByBooklet.set(assignment.booklet.id, assignment);
      }
    }
    const candidates = Array.from(acceptedByBooklet.values());
    if (candidates.length === 0) {
      return of<ReviewContext>({
        kind: 'forbidden',
        message: 'No tienes una asignación vigente para revisar este envío.',
      });
    }

    return forkJoin(
      candidates.map((assignment) =>
        this.submissions.getSubmissions(assignment.booklet.id).pipe(
          map((submissions) => ({ assignment, submissions, error: null })),
          catchError((error: unknown) => of({ assignment, submissions: [], error })),
        ),
      ),
    ).pipe(
      switchMap((results) => {
        for (const entry of results) {
          const submission = entry.submissions.find((item) => item.id === submissionId);
          if (submission) {
            return this.booklets.getBooklet(entry.assignment.booklet.id).pipe(
              map(
                (booklet): ReviewContext => ({
                  kind: 'ready',
                  assignment: entry.assignment,
                  booklet,
                  submission,
                  previousSubmissions: entry.submissions.filter((item) => item.id !== submissionId),
                }),
              ),
              catchError((error: unknown) =>
                isBookletForbiddenError(error)
                  ? of<ReviewContext>({
                      kind: 'forbidden',
                      message: bookletErrorMessage(
                        error,
                        'Ya no eres el revisor asignado de este cuadernillo.',
                      ),
                    })
                  : throwError(() => error),
              ),
            );
          }
        }
        // Sin poder leer todos los historiales no se sabe si el envío le corresponde.
        const failed = results.find(
          ({ error }) =>
            error !== null && !isBookletForbiddenError(error) && !isBookletNotFoundError(error),
        );
        if (failed) {
          return throwError(() => failed.error);
        }
        return of<ReviewContext>({
          kind: 'forbidden',
          message: 'No tienes una asignación vigente para revisar este envío.',
        });
      }),
    );
  }
}
