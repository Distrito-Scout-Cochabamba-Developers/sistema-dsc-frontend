import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { SubmissionStepper } from '@shared/components/indicators/submission-stepper/submission-stepper';
import { StateCard, type StateCardVariant } from '@shared/components/state-card';
import {
  AuditTimelineComponent,
  type AuditTimelineEvent,
} from '@shared/components/ui-elements/audit-timeline/audit-timeline.component';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import { advisoriesToTimelineEvents } from './advisory-timeline.utils';
import {
  bookletErrorMessage,
  isBookletForbiddenError,
  isBookletNotFoundError,
} from './booklet.errors';
import { type BookletDetailDto, isBookletClosed } from './booklet.models';
import { BookletActions } from './components/booklet-actions/booklet-actions';
import { BookletKeyDates } from './components/booklet-key-dates/booklet-key-dates';
import { SubmissionHistory } from './components/submission-history/submission-history';
import { reviewAssignmentsToTimelineEvents } from './review-assignment-timeline.utils';
import { BookletService } from './services/booklet.service';
import { injectSubmissionDownload } from './submission-download';

/** Error de carga listo para pintar. */
interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly retryable: boolean;
  readonly ctaLabel?: string;
  readonly ctaLink?: string;
}

const NOT_FOUND: LoadFailure = {
  title: 'No encontramos este cuadernillo',
  message: 'Revisa el enlace o vuelve al panel de seguimiento.',
  variant: 'info',
  retryable: false,
  ctaLabel: 'Volver al seguimiento',
  ctaLink: '/formacion/seguimiento',
};

/** Ordena como su historial: la vigente primero y, después, de la más reciente a la más antigua. */
function currentFirst<T extends { readonly id: number; readonly status: string }>(
  items: readonly T[],
  dateOf: (item: T) => string,
): readonly T[] {
  const isCurrent = ({ status }: T): boolean =>
    status === 'PENDING' || status === 'REQUESTED' || status === 'ACCEPTED';
  return [...items].sort(
    (a, b) =>
      Number(isCurrent(b)) - Number(isCurrent(a)) ||
      Date.parse(dateOf(b)) - Date.parse(dateOf(a)) ||
      b.id - a.id,
  );
}

function parsePositiveId(raw: string | undefined): number | null {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : null;
}

function toLoadFailure(error: unknown): LoadFailure {
  if (isBookletNotFoundError(error)) {
    return NOT_FOUND;
  }
  return isBookletForbiddenError(error)
    ? {
        title: 'No tienes permiso para ver este cuadernillo',
        message:
          'Esta vista está reservada para el Responsable de Formación Distrital y el Coordinador de Adultos en el Escultismo.',
        variant: 'info',
        retryable: false,
      }
    : {
        title: 'No se pudo cargar el detalle del cuadernillo',
        message: bookletErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
        variant: 'danger',
        retryable: true,
      };
}

/**
 * Detalle del cuadernillo (`/formacion/seguimiento/:id`) para los roles de supervisión: muestra
 * avance de envíos, fechas clave, versiones enviadas con descargas y observaciones, vínculos de
 * asesoría, asignaciones de revisor con su historial y cierre si corresponde.
 */
@Component({
  selector: 'app-booklet-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AuditTimelineComponent,
    BookletActions,
    BookletKeyDates,
    ButtonComponent,
    DscDatePipe,
    RouterLink,
    SkeletonComponent,
    StateCard,
    StatusBadge,
    SubmissionHistory,
    SubmissionStepper,
  ],
  templateUrl: './booklet-detail-page.html',
})
export class BookletDetailPage {
  /** Identificador del cuadernillo recibido desde la ruta (`/formacion/seguimiento/:id`). */
  readonly id = input<string>();

  private readonly service = inject(BookletService);
  private readonly session = inject(AuthSessionService);

  protected readonly actionableDetail = computed(() => {
    const detail = this.detail();
    return detail && !this.resource.isLoading() && !isBookletClosed(detail.booklet.status) &&
      this.session.hasRole('DISTRICT_TRAINING_MANAGER') ? detail : null;
  });

  private readonly bookletId = computed(() => parsePositiveId(this.id()));

  protected readonly resource = refreshableResource({
    params: () => this.bookletId() ?? undefined,
    stream: ({ params: id }) => this.service.getBookletDetail(id),
  });

  /** Detalle cargado; se conserva durante una recarga. */
  protected readonly detail = computed<BookletDetailDto | null>(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  protected readonly failure = computed<LoadFailure | null>(() => {
    if (this.bookletId() === null) {
      return NOT_FOUND;
    }
    const error = this.resource.error();
    return error ? toLoadFailure(error) : null;
  });

  protected readonly advisorSummary = computed<string>(() => {
    const advisory = this.detail()?.booklet.advisory;
    if (!advisory) {
      return 'Sin Asesor Personal de Formación';
    }
    if (advisory.status === 'ACCEPTED') {
      return advisory.advisor.fullName;
    }
    if (advisory.status === 'REQUESTED') {
      return `${advisory.advisor.fullName} (solicitud pendiente)`;
    }
    return 'Sin Asesor Personal de Formación vigente';
  });

  protected readonly isBookletClosed = isBookletClosed;

  protected readonly advisories = computed(() =>
    currentFirst(this.detail()?.advisories ?? [], (item) => item.requestedAt),
  );

  protected readonly reviewAssignments = computed(() =>
    currentFirst(this.detail()?.reviewAssignments ?? [], (item) => item.assignedAt),
  );

  protected readonly advisoryTimelineEvents = computed<readonly AuditTimelineEvent[]>(() =>
    advisoriesToTimelineEvents(this.advisories()),
  );

  protected readonly reviewAssignmentTimelineEvents = computed<readonly AuditTimelineEvent[]>(() =>
    reviewAssignmentsToTimelineEvents(this.reviewAssignments()),
  );

  protected readonly download = injectSubmissionDownload(this.bookletId);

  /** Vuelve a consultar el detalle del cuadernillo desde la API. */
  protected reload(): void {
    this.resource.reload();
  }
}
