import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { refreshableResource } from '@core/utils/refreshable-resource';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import {
  FilterBar,
  type FilterDefinition,
  type FilterValues,
} from '@shared/components/form-controls/filter-bar/filter-bar';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { StateCard, type StateCardVariant } from '@shared/components/state-card';
import {
  AuditTimelineComponent,
  type AuditTimelineEvent,
} from '@shared/components/ui-elements/audit-timeline/audit-timeline.component';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { STATUS_BADGE_MAP } from '@shared/components/ui-elements/status-badge/status-badge.map';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import { advisoriesToTimelineEvents } from './advisory-timeline.utils';
import { bookletErrorMessage, isBookletForbiddenError } from './booklet.errors';
import type { AdvisoryChangeDto, AdvisoryDto } from './booklet.models';
import { BookletService } from './services/booklet.service';

type AdvisoryCell = TemplateRef<DataTableCellContext<AdvisoryDto>>;

/** Error de carga listo para pintar. */
interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly retryable: boolean;
}

/** Resumen del cuadernillo abierto en el diálogo de línea de tiempo. */
interface SelectedBookletSummary {
  readonly bookletId: number;
  readonly leaderName: string;
  readonly levelCode: string;
  readonly advisoryCount: number;
}

function parsePositiveId(raw: string | null): number | null {
  if (!raw) {
    return null;
  }
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : null;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function toLoadFailure(error: unknown): LoadFailure {
  return isBookletForbiddenError(error)
    ? {
        title: 'No tienes permiso para ver los vínculos de asesoría',
        message:
          'Esta consulta está reservada para el Responsable de Formación Distrital y el Coordinador de Adultos en el Escultismo.',
        variant: 'info',
        retryable: false,
      }
    : {
        title: 'No se pudieron cargar los vínculos de asesoría',
        message: bookletErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
        variant: 'danger',
        retryable: true,
      };
}

/**
 * «Vínculos de asesoría» (`/formacion/vinculos`): supervisión de todos los vínculos de asesoría
 * y su historial de cambios en `app-audit-timeline`, para el Responsable de Formación Distrital y
 * el Coordinador de Adultos en el Escultismo. Admite `?bookletId={id}`.
 */
@Component({
  selector: 'app-advisory-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AuditTimelineComponent,
    ButtonComponent,
    DataTable,
    DialogComponent,
    DscDatePipe,
    FilterBar,
    RouterLink,
    SkeletonComponent,
    StateCard,
    StatusBadge,
  ],
  templateUrl: './advisory-history-page.html',
})
export class AdvisoryHistoryPage {
  private readonly service = inject(BookletService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly leaderCell = viewChild.required<AdvisoryCell>('leaderCell');
  private readonly advisorCell = viewChild.required<AdvisoryCell>('advisorCell');
  private readonly statusCell = viewChild.required<AdvisoryCell>('statusCell');
  private readonly requestedAtCell = viewChild.required<AdvisoryCell>('requestedAtCell');
  private readonly lastChangeCell = viewChild.required<AdvisoryCell>('lastChangeCell');
  private readonly actionsCell = viewChild.required<AdvisoryCell>('actionsCell');

  private readonly queryParams = toSignal(this.route.queryParamMap);

  /** Filtro de cuadernillo recibido en la URL (`?bookletId=id`). */
  protected readonly bookletIdFilter = computed(() =>
    parsePositiveId(this.queryParams()?.get('bookletId') ?? null),
  );

  protected readonly resource = refreshableResource({
    params: () => ({ bookletId: this.bookletIdFilter() }),
    stream: ({ params }) => this.service.getAdvisories(params.bookletId ?? undefined),
  });

  protected readonly filters: readonly FilterDefinition[] = [
    {
      key: 'query',
      label: 'Buscar',
      type: 'search',
      placeholder: 'Dirigente o Asesor Personal de Formación',
    },
    {
      key: 'status',
      label: 'Estado',
      type: 'select',
      placeholder: 'Todos los estados',
      options: [
        { value: 'REQUESTED', label: STATUS_BADGE_MAP.REQUESTED.label },
        { value: 'ACCEPTED', label: STATUS_BADGE_MAP.ACCEPTED.label },
        { value: 'REJECTED', label: STATUS_BADGE_MAP.REJECTED.label },
        { value: 'TERMINATED', label: STATUS_BADGE_MAP.TERMINATED.label },
        { value: 'CANCELLED', label: STATUS_BADGE_MAP.CANCELLED.label },
      ],
    },
  ];

  /** Filtros aplicados; se reinician al cambiar de cuadernillo. */
  protected readonly activeFilters = linkedSignal<number | null, FilterValues>({
    source: this.bookletIdFilter,
    computation: () => ({}),
  });

  /** Cuadernillo seleccionado para inspeccionar su historial completo en el diálogo. */
  protected readonly selectedBookletId = signal<number | null>(null);

  /** Datos cargados; se conservan durante una recarga. */
  protected readonly advisories = computed<readonly AdvisoryDto[] | null>(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  protected readonly failure = computed<LoadFailure | null>(() => {
    const error = this.resource.error();
    return error ? toLoadFailure(error) : null;
  });

  /** Vínculos filtrados por texto y estado. */
  protected readonly filteredAdvisories = computed<readonly AdvisoryDto[]>(() => {
    const all = this.advisories() ?? [];
    const values = this.activeFilters();
    const query = normalizeText(values['query'] ?? '');
    const status = values['status'] ?? '';

    return all.filter((item) => {
      if (status && item.status !== status) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        normalizeText(item.leader.fullName).includes(query) ||
        normalizeText(item.advisor.fullName).includes(query) ||
        normalizeText(item.levelCode).includes(query)
      );
    });
  });

  /** Línea de tiempo en línea cuando la vista está filtrada por `?bookletId=id`. */
  protected readonly filteredBookletTimelineEvents = computed<readonly AuditTimelineEvent[]>(() => {
    if (this.bookletIdFilter() === null) {
      return [];
    }
    return advisoriesToTimelineEvents(this.advisories() ?? []);
  });

  /** Todos los vínculos del cuadernillo abierto en el diálogo de historial. */
  private readonly selectedBookletAdvisories = computed<readonly AdvisoryDto[]>(() => {
    const id = this.selectedBookletId();
    if (id === null) {
      return [];
    }
    return (this.advisories() ?? []).filter((item) => item.bookletId === id);
  });

  protected readonly selectedBookletSummary = computed<SelectedBookletSummary | null>(() => {
    const items = this.selectedBookletAdvisories();
    const first = items[0];
    if (!first) {
      return null;
    }
    return {
      bookletId: first.bookletId,
      leaderName: first.leader.fullName,
      levelCode: first.levelCode,
      advisoryCount: items.length,
    };
  });

  protected readonly selectedTimelineEvents = computed<readonly AuditTimelineEvent[]>(() =>
    advisoriesToTimelineEvents(this.selectedBookletAdvisories()),
  );

  protected readonly columns = computed<readonly DataTableColumn<AdvisoryDto>[]>(() => [
    { key: 'leader', header: 'Dirigente', cell: this.leaderCell() },
    { key: 'levelCode', header: 'Nivel' },
    { key: 'advisor', header: 'Asesor Personal de Formación', cell: this.advisorCell() },
    { key: 'status', header: 'Estado', cell: this.statusCell() },
    { key: 'requestedAt', header: 'Solicitado el', cell: this.requestedAtCell() },
    { key: 'lastChange', header: 'Último cambio', cell: this.lastChangeCell() },
    { key: 'actions', header: 'Acciones', align: 'end', cell: this.actionsCell() },
  ]);

  protected readonly trackAdvisory = (row: AdvisoryDto): number => row.id;

  /** Recarga la lista de vínculos desde el backend. */
  protected reload(): void {
    this.resource.reload();
  }

  protected onFilterChange(values: FilterValues): void {
    this.activeFilters.set(values);
  }

  protected openHistory(bookletId: number): void {
    this.selectedBookletId.set(bookletId);
  }

  protected closeHistory(): void {
    this.selectedBookletId.set(null);
  }

  protected clearBookletFilter(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { bookletId: null },
      queryParamsHandling: 'merge',
      scroll: 'manual',
    });
  }

  protected latestChangeOf(advisory: AdvisoryDto): AdvisoryChangeDto | null {
    if (advisory.changes.length === 0) {
      return null;
    }
    return [...advisory.changes].sort(
      (a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime(),
    )[0]!;
  }
}
