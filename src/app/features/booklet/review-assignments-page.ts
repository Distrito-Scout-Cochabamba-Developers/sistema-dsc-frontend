import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { StateCard, type StateCardVariant } from '@shared/components/state-card';
import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { STATUS_BADGE_MAP } from '@shared/components/ui-elements/status-badge/status-badge.map';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import {
  bookletErrorMessage,
  isBookletConflictError,
  isBookletForbiddenError,
  isMissingLeaderError,
} from './booklet.errors';
import type { ReviewAssignmentDto } from './booklet.models';
import { ReviewService } from './services/review.service';

type AssignmentCell = TemplateRef<DataTableCellContext<ReviewAssignmentDto>>;

/** Decisión pendiente de confirmación sobre una asignación de revisor. */
interface PendingDecision {
  readonly assignment: ReviewAssignmentDto;
  readonly kind: 'accept' | 'reject';
}

/** Error de carga listo para pintar. */
interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly retryable: boolean;
}

function parsePositiveId(raw: string | null): number | null {
  if (!raw) {
    return null;
  }
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : null;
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
        title: 'No se pudieron cargar tus revisiones',
        message: bookletErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
        variant: 'danger',
        retryable: true,
      };
}

/**
 * Bandeja del revisor (`/formacion/revisiones`): asignaciones pendientes de aceptar o rechazar y
 * cuadernillos aceptados para revisar sus envíos. Admite `?asignacion={id}` para destacar una
 * asignación desde una notificación y recarga si el parámetro cambia con la pantalla abierta.
 */
@Component({
  selector: 'app-review-assignments-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    ButtonComponent,
    DataTable,
    DialogComponent,
    DscDatePipe,
    ErrorNotice,
    RouterLink,
    SkeletonComponent,
    StateCard,
    StatusBadge,
  ],
  templateUrl: './review-assignments-page.html',
})
export class ReviewAssignmentsPage {
  private readonly service = inject(ReviewService);
  private readonly toasts = inject(NotificationToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  private readonly pendingLeaderCell = viewChild.required<AssignmentCell>('pendingLeaderCell');
  private readonly pendingLevelCell = viewChild.required<AssignmentCell>('pendingLevelCell');
  private readonly pendingBranchCell = viewChild.required<AssignmentCell>('pendingBranchCell');
  private readonly pendingDateCell = viewChild.required<AssignmentCell>('pendingDateCell');
  private readonly pendingActionsCell = viewChild.required<AssignmentCell>('pendingActionsCell');
  private readonly acceptedLeaderCell = viewChild.required<AssignmentCell>('acceptedLeaderCell');
  private readonly acceptedLevelCell = viewChild.required<AssignmentCell>('acceptedLevelCell');
  private readonly acceptedBranchCell = viewChild.required<AssignmentCell>('acceptedBranchCell');
  private readonly acceptedStatusCell = viewChild.required<AssignmentCell>('acceptedStatusCell');
  private readonly acceptedActionsCell = viewChild.required<AssignmentCell>('acceptedActionsCell');

  private readonly queryParams = toSignal(this.route.queryParamMap);

  /** Identificador recibido en `?asignacion=id`, si es válido. */
  protected readonly highlightedId = computed(() =>
    parsePositiveId(this.queryParams()?.get('asignacion') ?? null),
  );

  protected readonly resource = refreshableResource({
    // Una notificación puede enlazar una asignación nueva con la pantalla ya abierta.
    params: () => ({ assignmentId: this.highlightedId() }),
    stream: () => this.service.getMyAssignments(),
  });

  /** Asignación que el revisor pidió aceptar o rechazar (abre `app-dialog`). */
  protected readonly pendingDecision = signal<PendingDecision | null>(null);

  /** Petición de aceptación o rechazo en curso. */
  protected readonly submittingDecision = signal(false);
  protected readonly decisionError = signal('');

  /** Datos cargados; se conservan durante una recarga. */
  protected readonly assignments = computed<readonly ReviewAssignmentDto[] | null>(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  protected readonly failure = computed<LoadFailure | null>(() => {
    const error = this.resource.error();
    return error ? toLoadFailure(error) : null;
  });

  /** Asignaciones pendientes; la destacada por `?asignacion=id` se ubica primero. */
  protected readonly pendingAssignments = computed<readonly ReviewAssignmentDto[]>(() => {
    const list = (this.assignments() ?? []).filter((item) => item.status === 'PENDING');
    const targetId = this.highlightedId();
    if (targetId === null) {
      return list;
    }
    return [...list].sort((a, b) => Number(b.id === targetId) - Number(a.id === targetId));
  });

  /** Cuadernillos cuya asignación ya fue aceptada por el revisor. */
  protected readonly acceptedAssignments = computed<readonly ReviewAssignmentDto[]>(() =>
    (this.assignments() ?? []).filter((item) => item.status === 'ACCEPTED'),
  );

  /** Aviso cuando `?asignacion=id` no corresponde a una asignación pendiente. */
  protected readonly highlightedNotice = computed<string | null>(() => {
    const targetId = this.highlightedId();
    const loaded = this.assignments();
    if (targetId === null || loaded === null || this.resource.isLoading()) {
      return null;
    }
    const found = loaded.find((item) => item.id === targetId);
    if (!found) {
      return 'La asignación enlazada ya no está disponible en tu bandeja.';
    }
    if (found.status === 'PENDING') {
      return null;
    }
    const statusLabel = STATUS_BADGE_MAP[found.status].label.toLowerCase();
    return `La asignación del cuadernillo de ${found.booklet.leader.fullName} ya figura en estado «${statusLabel}».`;
  });

  protected readonly pendingColumns = computed<readonly DataTableColumn<ReviewAssignmentDto>[]>(() => [
    { key: 'leader', header: 'Dirigente', cell: this.pendingLeaderCell() },
    { key: 'level', header: 'Nivel', cell: this.pendingLevelCell() },
    { key: 'branch', header: 'Rama', cell: this.pendingBranchCell() },
    { key: 'assignedAt', header: 'Asignada el', cell: this.pendingDateCell() },
    { key: 'actions', header: 'Acciones', align: 'end', cell: this.pendingActionsCell() },
  ]);

  protected readonly acceptedColumns = computed<readonly DataTableColumn<ReviewAssignmentDto>[]>(() => [
    { key: 'leader', header: 'Dirigente', cell: this.acceptedLeaderCell() },
    { key: 'level', header: 'Nivel', cell: this.acceptedLevelCell() },
    { key: 'branch', header: 'Rama', cell: this.acceptedBranchCell() },
    { key: 'status', header: 'Estado', cell: this.acceptedStatusCell() },
    { key: 'actions', header: 'Acciones', align: 'end', cell: this.acceptedActionsCell() },
  ]);

  protected readonly trackAssignment = (row: ReviewAssignmentDto): number => row.id;

  /** Recarga las asignaciones del revisor. */
  protected reload(): void {
    this.resource.reload();
  }

  protected isHighlighted(assignment: ReviewAssignmentDto): boolean {
    return this.highlightedId() === assignment.id;
  }

  protected askDecision(assignment: ReviewAssignmentDto, kind: 'accept' | 'reject'): void {
    this.pendingDecision.set({ assignment, kind });
  }

  protected closeDecisionDialog(): void {
    if (!this.submittingDecision()) {
      this.pendingDecision.set(null);
      this.decisionError.set('');
    }
  }

  protected confirmDecision(): void {
    const current = this.pendingDecision();
    if (!current || this.submittingDecision()) {
      return;
    }
    this.submittingDecision.set(true);
    this.decisionError.set('');
    const request$ =
      current.kind === 'accept'
        ? this.service.acceptAssignment(current.assignment.id)
        : this.service.rejectAssignment(current.assignment.id);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.submittingDecision.set(false);
        this.pendingDecision.set(null);
        const verb = current.kind === 'accept' ? 'Aceptaste' : 'Rechazaste';
        this.toasts.success(
          `${verb} la asignación del cuadernillo de ${current.assignment.booklet.leader.fullName}.`,
        );
        this.reload();
      },
      error: (error: unknown) => {
        this.submittingDecision.set(false);
        const fallback =
          current.kind === 'accept'
            ? 'No se pudo aceptar la asignación. Inténtalo de nuevo.'
            : 'No se pudo rechazar la asignación. Inténtalo de nuevo.';
        const message = bookletErrorMessage(error, fallback);
        if (isBookletConflictError(error) || isBookletForbiddenError(error)) {
          this.toasts.error(message);
          this.pendingDecision.set(null);
          this.reload();
          return;
        }
        this.decisionError.set(message);
      },
    });
  }
}
