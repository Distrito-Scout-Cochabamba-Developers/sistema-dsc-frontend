import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import {
  FilterBar,
  type FilterDefinition,
  type FilterValues,
} from '@shared/components/form-controls/filter-bar/filter-bar';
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
  isBookletForbiddenError,
  isBookletInvalidRequestError,
} from './booklet.errors';
import {
  type BookletKeyDatesDto,
  type BookletStatus,
  type BookletTrackingDto,
  type BookletTrackingFilters,
  type KeyDateDto,
  type TrackingAlert,
  type TrackingItemDto,
  type TrackingOptionsDto,
  isBookletClosed,
} from './booklet.models';
import { KeyDateState } from './components/key-date-state/key-date-state';
import { BookletService } from './services/booklet.service';
import { submissionTitle } from './submission-guide';
import {
  TRACKING_ALERT_CODES,
  TRACKING_ALERT_META,
  type TrackingAlertMeta,
  formatDaysSinceSubmission,
  trackingAlertDescription,
} from './tracking-alerts';

type TrackingCell = TemplateRef<DataTableCellContext<TrackingItemDto>>;

/** Próximo plazo de un cuadernillo. */
interface NextDeadline {
  readonly key: keyof BookletKeyDatesDto;
  readonly label: string;
  readonly keyDate: KeyDateDto;
  /** `false` si es un plazo sin novedad o si una alerta ya dice lo mismo. */
  readonly showState: boolean;
}

/** Error de carga listo para pintar. */
interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly action: 'retry' | 'clear-filters' | null;
}

const TRACKING_FILTER_KEYS = [
  'status',
  'levelCode',
  'branchCode',
  'scoutGroupId',
  'advisorPersonId',
  'reviewerPersonId',
  'alert',
] as const;

const BOOKLET_STATUS_OPTIONS: readonly BookletStatus[] = [
  'AWAITING_ADVISOR',
  'IN_PROGRESS',
  'THIRD_SUBMISSION_APPROVED',
  'LEVEL_CONFIRMED',
  'NOT_APPROVED',
];

const LEVEL_OPTIONS = [
  { value: 'IM I-II', label: 'Insignia de Madera I-II' },
  { value: 'IM III', label: 'Insignia de Madera III' },
] as const;

const BRANCH_OPTIONS = [
  { value: 'CUBS', label: 'Lobatos' },
  { value: 'SCOUTS', label: 'Exploradores' },
  { value: 'VENTURERS', label: 'Pioneros' },
  { value: 'ROVERS', label: 'Rovers' },
] as const;

const EMPTY_OPTIONS: TrackingOptionsDto = {
  scoutGroups: [],
  advisors: [],
  reviewers: [],
};

function toLoadFailure(error: unknown, hasActiveFilters: boolean): LoadFailure {
  if (isBookletForbiddenError(error)) {
    return {
      title: 'No tienes permiso para ver el seguimiento de cuadernillos',
      message:
        'Este panel está reservado para el Responsable de Formación Distrital y el Coordinador de Adultos en el Escultismo.',
      variant: 'info',
      action: null,
    };
  }
  if (hasActiveFilters && isBookletInvalidRequestError(error)) {
    return {
      title: 'Los filtros elegidos no son válidos',
      message: bookletErrorMessage(error, 'Limpia los filtros para volver a ver los cuadernillos.'),
      variant: 'danger',
      action: 'clear-filters',
    };
  }
  return {
    title: 'No se pudo cargar el seguimiento de cuadernillos',
    message: bookletErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
    variant: 'danger',
    action: 'retry',
  };
}

/**
 * Panel de seguimiento de cuadernillos (`/formacion/seguimiento`): muestra todos los cuadernillos
 * del distrito, su avance, plazos, días transcurridos y alertas operativas con filtros combinables
 * persistidos en la URL para los roles de supervisión.
 */
@Component({
  selector: 'app-booklet-tracking-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    ButtonComponent,
    DataTable,
    DscDatePipe,
    EmptyStateComponent,
    FilterBar,
    KeyDateState,
    RouterLink,
    SkeletonComponent,
    StateCard,
    StatusBadge,
  ],
  templateUrl: './booklet-tracking-page.html',
})
export class BookletTrackingPage {
  private readonly service = inject(BookletService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly leaderCell = viewChild.required<TrackingCell>('leaderCell');
  private readonly participantsCell = viewChild.required<TrackingCell>('participantsCell');
  private readonly progressCell = viewChild.required<TrackingCell>('progressCell');
  private readonly attentionCell = viewChild.required<TrackingCell>('attentionCell');
  private readonly actionsCell = viewChild.required<TrackingCell>('actionsCell');

  private readonly queryParams = toSignal(this.route.queryParamMap);

  /** Filtros activos leídos desde los parámetros de consulta de la URL. */
  protected readonly activeFilters = computed<FilterValues>(() => {
    const map = this.queryParams();
    const values: Record<string, string> = {};
    for (const key of TRACKING_FILTER_KEYS) {
      values[key] = map?.get(key)?.trim() ?? '';
    }
    return values;
  });

  protected readonly hasActiveFilters = computed(() =>
    Object.values(this.activeFilters()).some((value) => value.length > 0),
  );

  private readonly requestFilters = computed<BookletTrackingFilters>(() => {
    const values = this.activeFilters();
    return {
      status: values['status'] ?? '',
      levelCode: values['levelCode'] ?? '',
      branchCode: values['branchCode'] ?? '',
      scoutGroupId: values['scoutGroupId'] ?? '',
      advisorPersonId: values['advisorPersonId'] ?? '',
      reviewerPersonId: values['reviewerPersonId'] ?? '',
      alert: values['alert'] ?? '',
    };
  });

  protected readonly resource = refreshableResource({
    params: () => this.requestFilters(),
    stream: ({ params }) => this.service.getTracking(params),
  });

  /** Última respuesta válida; se conserva mientras se recargan filtros. */
  protected readonly tracking = computed<BookletTrackingDto | null>(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  /** Opciones sin filtrar devueltas por el backend, conservadas durante recargas. */
  private readonly options = linkedSignal<TrackingOptionsDto | undefined, TrackingOptionsDto>({
    source: () => (this.resource.hasValue() ? this.resource.value().options : undefined),
    computation: (incoming, previous) => incoming ?? previous?.value ?? EMPTY_OPTIONS,
  });

  /** Indica si ya hubo al menos una respuesta exitosa para mantener la barra de filtros visible. */
  protected readonly initialized = linkedSignal<boolean, boolean>({
    source: () => this.resource.hasValue(),
    computation: (hasValue, previous) => hasValue || (previous?.value ?? false),
  });

  protected readonly failure = computed<LoadFailure | null>(() => {
    const error = this.resource.error();
    return error ? toLoadFailure(error, this.hasActiveFilters()) : null;
  });

  protected readonly items = computed<readonly TrackingItemDto[]>(
    () => this.tracking()?.items ?? [],
  );

  /** Definición de los filtros combinables conectados a `app-filter-bar`. */
  protected readonly filters = computed<readonly FilterDefinition[]>(() => {
    const { scoutGroups, advisors, reviewers } = this.options();
    return [
      {
        key: 'status',
        label: 'Estado',
        type: 'select',
        placeholder: 'Todos los estados',
        options: BOOKLET_STATUS_OPTIONS.map((code) => ({
          value: code,
          label: STATUS_BADGE_MAP[code].label,
        })),
      },
      {
        key: 'levelCode',
        label: 'Nivel',
        type: 'select',
        placeholder: 'Todos los niveles',
        options: LEVEL_OPTIONS,
      },
      {
        key: 'branchCode',
        label: 'Rama',
        type: 'select',
        placeholder: 'Todas las ramas',
        options: BRANCH_OPTIONS,
      },
      {
        key: 'scoutGroupId',
        label: 'Grupo Scout',
        type: 'select',
        placeholder: 'Todos los grupos',
        options: scoutGroups.map((group) => ({
          value: String(group.id),
          label: group.name,
        })),
      },
      {
        key: 'advisorPersonId',
        label: 'Asesor Personal de Formación',
        type: 'select',
        placeholder: 'Todos los asesores',
        options: advisors.map((person) => ({
          value: String(person.personId),
          label: person.fullName,
        })),
      },
      {
        key: 'reviewerPersonId',
        label: 'Revisor',
        type: 'select',
        placeholder: 'Todos los revisores',
        options: reviewers.map((person) => ({
          value: String(person.personId),
          label: person.fullName,
        })),
      },
      {
        key: 'alert',
        label: 'Alerta',
        type: 'select',
        placeholder: 'Todas las alertas',
        options: TRACKING_ALERT_CODES.map((code) => ({
          value: code,
          label: TRACKING_ALERT_META[code].label,
        })),
      },
    ];
  });

  protected readonly columns = computed<readonly DataTableColumn<TrackingItemDto>[]>(() => [
    { key: 'leader', header: 'Dirigente', cell: this.leaderCell() },
    { key: 'participants', header: 'Asesor y revisor', cell: this.participantsCell() },
    { key: 'progress', header: 'Avance', cell: this.progressCell() },
    { key: 'attention', header: 'Próximo plazo y alertas', cell: this.attentionCell() },
    { key: 'actions', header: 'Detalle', align: 'end', cell: this.actionsCell() },
  ]);

  protected readonly submissionTitle = submissionTitle;
  protected readonly formatDays = formatDaysSinceSubmission;

  protected readonly trackItem = (row: TrackingItemDto): number => row.id;

  /** Devuelve los metadatos visibles de una alerta de seguimiento. */
  protected metaOf(alert: TrackingAlert): TrackingAlertMeta {
    return TRACKING_ALERT_META[alert];
  }

  /** Descripción accesible de una alerta con el plazo de revisión vigente. */
  protected descriptionOf(alert: TrackingAlert): string {
    return trackingAlertDescription(alert, this.tracking()?.reviewDays);
  }

  /** Recarga el panel con los filtros vigentes. */
  protected reload(): void {
    this.resource.reload();
  }

  /** Persiste en la URL los filtros combinados emitidos por `app-filter-bar`. */
  protected onFilterChange(values: FilterValues): void {
    const queryParams: Record<string, string | null> = {};
    for (const key of TRACKING_FILTER_KEYS) {
      const value = values[key]?.trim() ?? '';
      queryParams[key] = value.length > 0 ? value : null;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }

  /** Limpia todos los filtros de la URL. */
  protected clearFilters(): void {
    this.onFilterChange({});
  }

  /** Nivel, rama confirmada y Grupo Scout del dirigente, en una línea. */
  protected contextOf({ levelCode, branch, scoutGroup }: TrackingItemDto): string {
    return [levelCode, branch?.name ?? 'Rama sin confirmar', scoutGroup?.name]
      .filter(Boolean)
      .join(' · ');
  }

  /** Primer plazo sin cumplir de un cuadernillo abierto; el detalle muestra los demás. */
  protected nextDeadline({ status, keyDates, alerts }: TrackingItemDto): NextDeadline | null {
    if (!keyDates || isBookletClosed(status)) {
      return null;
    }
    const deadlines = [
      { key: 'cycleEnd', label: 'Fin del ciclo', keyDate: keyDates.cycleEnd },
      { key: 'secondSubmission', label: 'Segundo envío', keyDate: keyDates.secondSubmission },
      { key: 'thirdSubmission', label: 'Tercer envío', keyDate: keyDates.thirdSubmission },
    ] as const;
    const next = deadlines.find(({ keyDate }) => keyDate.status !== 'MET');
    if (!next) {
      return null;
    }
    const toldByAlert = next.keyDate.overdue && alerts.includes('KEY_DATE_OVERDUE');
    return { ...next, showState: next.keyDate.status !== 'UPCOMING' && !toldByAlert };
  }
}
