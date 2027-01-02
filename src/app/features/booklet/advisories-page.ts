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

import type { SubmissionBlocker } from '@core/models/submission-blocker';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { ReasonDialogComponent } from '@shared/components/overlays/reason-dialog/reason-dialog';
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
import {
  type AdvisoryDto,
  type MyAdvisoryDto,
  type NextSubmissionDto,
  isBookletClosed,
} from './booklet.models';
import { submissionTitle } from './submission-guide';
import { BookletService } from './services/booklet.service';

type AdvisoryCell = TemplateRef<DataTableCellContext<AdvisoryDto>>;
type ActiveCell = TemplateRef<DataTableCellContext<MyAdvisoryDto>>;

/** Decisión pendiente de confirmación sobre una solicitud de asesoría. */
interface PendingDecision {
  readonly advisory: AdvisoryDto;
  readonly kind: 'accept' | 'reject';
}

/** Error de carga listo para pintar. */
interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly retryable: boolean;
}

const BLOCKER_LABELS: Readonly<Record<SubmissionBlocker, string>> = {
  BRANCH_MISSING: 'El dirigente debe registrar su rama',
  BRANCH_UPDATE_PENDING: 'El dirigente debe actualizar su rama',
};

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
        title: 'No se pudieron cargar tus asesorías',
        message: bookletErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
        variant: 'danger',
        retryable: true,
      };
}

/**
 * «Mis asesorías» (`/formacion/asesorias`): bandeja de solicitudes pendientes (con aceptar y
 * rechazar) y lista de dirigentes en vías de aprobación que acompaña el Asesor Personal de
 * Formación. Admite `?solicitud={id}` para destacar una solicitud desde una notificación.
 */
@Component({
  selector: 'app-advisories-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    ButtonComponent,
    DataTable,
    DialogComponent,
    DscDatePipe,
    ErrorNotice,
    ReasonDialogComponent,
    RouterLink,
    SkeletonComponent,
    StateCard,
    StatusBadge,
  ],
  templateUrl: './advisories-page.html',
})
export class AdvisoriesPage {
  private readonly service = inject(BookletService);
  private readonly toasts = inject(NotificationToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  private readonly requestLeaderCell = viewChild.required<AdvisoryCell>('requestLeaderCell');
  private readonly requestDateCell = viewChild.required<AdvisoryCell>('requestDateCell');
  private readonly requestActionsCell = viewChild.required<AdvisoryCell>('requestActionsCell');
  private readonly activeLeaderCell = viewChild.required<ActiveCell>('activeLeaderCell');
  private readonly activeNextCell = viewChild.required<ActiveCell>('activeNextCell');
  private readonly activeSinceCell = viewChild.required<ActiveCell>('activeSinceCell');
  private readonly activeActionsCell = viewChild.required<ActiveCell>('activeActionsCell');

  private readonly queryParams = toSignal(this.route.queryParamMap);

  /** Identificador recibido en `?solicitud=id`, si es válido. */
  protected readonly highlightedId = computed(() =>
    parsePositiveId(this.queryParams()?.get('solicitud') ?? null),
  );

  protected readonly resource = refreshableResource({
    // Una notificación puede enlazar una solicitud posterior a la última carga.
    params: () => ({ requestId: this.highlightedId() }),
    stream: () => this.service.getMyAdvisories(),
  });

  /** Solicitud que el asesor pidió aceptar o rechazar (abre `app-dialog`). */
  protected readonly pendingDecision = signal<PendingDecision | null>(null);

  /** Petición de aceptación o rechazo en curso. */
  protected readonly submittingDecision = signal(false);
  protected readonly decisionError = signal('');

  /** Vínculo activo que el asesor pidió terminar (abre `app-reason-dialog`). */
  protected readonly terminatingAdvisory = signal<AdvisoryDto | null>(null);

  /** Petición de término de vínculo en curso. */
  protected readonly terminating = signal(false);
  protected readonly terminateError = signal('');

  /** Datos cargados; se conservan durante una recarga. */
  protected readonly advisories = computed<readonly MyAdvisoryDto[] | null>(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  protected readonly failure = computed<LoadFailure | null>(() => {
    const error = this.resource.error();
    return error ? toLoadFailure(error) : null;
  });

  /** Solicitudes pendientes; la destacada por `?solicitud=id` se ubica primero. */
  protected readonly pendingRequests = computed<readonly AdvisoryDto[]>(() => {
    const list = (this.advisories() ?? []).filter(
      (item) => item.status === 'REQUESTED' && !isBookletClosed(item.bookletStatus),
    );
    const targetId = this.highlightedId();
    if (targetId === null) {
      return list;
    }
    return [...list].sort((a, b) => Number(b.id === targetId) - Number(a.id === targetId));
  });

  /** Vínculos aceptados que acompaña el asesor; primero los que esperan un envío suyo. */
  protected readonly activeAdvisories = computed<readonly MyAdvisoryDto[]>(() =>
    (this.advisories() ?? [])
      .filter((item) => item.status === 'ACCEPTED' && !isBookletClosed(item.bookletStatus))
      .sort((a, b) => Number(!!b.nextSubmission) - Number(!!a.nextSubmission)),
  );

  /** Un vínculo por cuadernillo cerrado; si hay varios, manda el aceptado, que aún permite leerlo. */
  protected readonly closedAdvisories = computed<readonly AdvisoryDto[]>(() => {
    const byBooklet = new Map<number, AdvisoryDto>();
    for (const item of this.advisories() ?? []) {
      if (!isBookletClosed(item.bookletStatus)) {
        continue;
      }
      if (
        item.status === 'ACCEPTED' ||
        (item.status === 'TERMINATED' && !byBooklet.has(item.bookletId))
      ) {
        byBooklet.set(item.bookletId, item);
      }
    }
    return [...byBooklet.values()];
  });

  /** Aviso cuando `?solicitud=id` no corresponde a una solicitud pendiente. */
  protected readonly highlightedNotice = computed<string | null>(() => {
    const targetId = this.highlightedId();
    const loaded = this.advisories();
    if (targetId === null || loaded === null) {
      return null;
    }
    const found = loaded.find((item) => item.id === targetId);
    if (!found) {
      return 'La solicitud enlazada ya no está disponible en tu bandeja.';
    }
    if (isBookletClosed(found.bookletStatus)) {
      return 'El cuadernillo de esta solicitud ya se cerró.';
    }
    if (found.status === 'REQUESTED') {
      return null;
    }
    const statusLabel = STATUS_BADGE_MAP[found.status].label.toLowerCase();
    return `La solicitud de ${found.leader.fullName} ya figura en estado «${statusLabel}».`;
  });

  protected readonly requestColumns = computed<readonly DataTableColumn<AdvisoryDto>[]>(() => [
    { key: 'leader', header: 'Dirigente', cell: this.requestLeaderCell() },
    { key: 'levelCode', header: 'Nivel' },
    { key: 'requestedAt', header: 'Solicitada el', cell: this.requestDateCell() },
    { key: 'actions', header: 'Acciones', align: 'end', cell: this.requestActionsCell() },
  ]);

  protected readonly activeColumns = computed<readonly DataTableColumn<MyAdvisoryDto>[]>(() => [
    { key: 'leader', header: 'Dirigente', cell: this.activeLeaderCell() },
    { key: 'levelCode', header: 'Nivel' },
    { key: 'next', header: 'Te toca hacer', cell: this.activeNextCell() },
    { key: 'since', header: 'Desde', cell: this.activeSinceCell() },
    { key: 'actions', header: 'Acciones', align: 'end', cell: this.activeActionsCell() },
  ]);

  protected readonly trackAdvisory = (row: AdvisoryDto): number => row.id;

  /** Recarga las solicitudes y vínculos del asesor. */
  protected reload(): void {
    this.resource.reload();
  }

  protected nextSubmissionLabel({ number, version }: NextSubmissionDto): string {
    const title = submissionTitle(number);
    return version > 1 ? `${title}, versión ${version}` : title;
  }

  protected blockerLabel(blocker: SubmissionBlocker): string {
    return BLOCKER_LABELS[blocker];
  }

  protected isHighlighted(advisory: AdvisoryDto): boolean {
    return this.highlightedId() === advisory.id;
  }

  protected acceptedAtOf(advisory: AdvisoryDto): string {
    const accepted = [...advisory.changes].reverse().find((c) => c.status === 'ACCEPTED');
    return accepted?.changedAt ?? advisory.requestedAt;
  }

  protected askDecision(advisory: AdvisoryDto, kind: 'accept' | 'reject'): void {
    this.pendingDecision.set({ advisory, kind });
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
        ? this.service.acceptAdvisory(current.advisory.id)
        : this.service.rejectAdvisory(current.advisory.id);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.submittingDecision.set(false);
        this.pendingDecision.set(null);
        const verb = current.kind === 'accept' ? 'Aceptaste' : 'Rechazaste';
        this.toasts.success(`${verb} la solicitud de ${current.advisory.leader.fullName}.`);
        this.reload();
      },
      error: (error: unknown) => {
        this.submittingDecision.set(false);
        const fallback =
          current.kind === 'accept'
            ? 'No se pudo aceptar la solicitud. Inténtalo de nuevo.'
            : 'No se pudo rechazar la solicitud. Inténtalo de nuevo.';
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

  protected requestTerminate(advisory: AdvisoryDto): void {
    this.terminatingAdvisory.set(advisory);
  }

  protected closeTerminateDialog(): void {
    if (!this.terminating()) {
      this.terminatingAdvisory.set(null);
      this.terminateError.set('');
    }
  }

  protected confirmTerminate(reason: string): void {
    const advisory = this.terminatingAdvisory();
    if (!advisory || this.terminating()) {
      return;
    }
    this.terminating.set(true);
    this.terminateError.set('');
    this.service
      .terminateAdvisory(advisory.id, reason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.terminating.set(false);
          this.terminatingAdvisory.set(null);
          this.toasts.success(`Vínculo con ${advisory.leader.fullName} terminado.`);
          this.reload();
        },
        error: (error: unknown) => {
          this.terminating.set(false);
          const message = bookletErrorMessage(
            error,
            'No se pudo terminar el vínculo. Inténtalo de nuevo.',
          );
          if (isBookletConflictError(error) || isBookletForbiddenError(error)) {
            this.toasts.error(message);
            this.terminatingAdvisory.set(null);
            this.reload();
            return;
          }
          this.terminateError.set(message);
        },
      });
  }
}
