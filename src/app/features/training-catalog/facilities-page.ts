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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  FilterBar,
  type FilterDefinition,
  type FilterValues,
} from '@shared/components/form-controls/filter-bar/filter-bar';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { StateCard } from '@shared/components/state-card';
import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';
import { matchesSearch } from '@shared/utils/matches-search';

import { FacilityFormDialog } from './components/facility-form-dialog';
import { FacilityService } from './services/facility';
import type {
  ExceedingSessionApiDto,
  FacilityApiDto,
  UpdatedFacilityApiDto,
} from './training-catalog.models';

type FacilityCell = TemplateRef<DataTableCellContext<FacilityApiDto>>;

/** Administración de los lugares donde se realizan las sesiones presenciales. */
@Component({
  selector: 'app-facilities-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    ButtonComponent,
    DataTable,
    DialogComponent,
    DscDatePipe,
    FacilityFormDialog,
    FilterBar,
    StateCard,
  ],
  templateUrl: './facilities-page.html',
})
export class FacilitiesPage {
  private readonly service = inject(FacilityService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly nameCell = viewChild.required<FacilityCell>('nameCell');
  private readonly capacityCell = viewChild.required<FacilityCell>('capacityCell');
  private readonly actionsCell = viewChild.required<FacilityCell>('actionsCell');

  protected readonly facilities = signal<readonly FacilityApiDto[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<FacilityApiDto | null>(null);
  protected readonly deleting = signal<FacilityApiDto | null>(null);
  protected readonly removing = signal(false);
  /** Lugares con un cambio de estado en curso. */
  protected readonly busyIds = signal<ReadonlySet<number>>(new Set());
  /** Programaciones que la última edición dejó por encima de la capacidad. */
  protected readonly exceeding = signal<readonly ExceedingSessionApiDto[]>([]);
  protected readonly filterValues = signal<FilterValues>({});

  protected readonly filters: readonly FilterDefinition[] = [
    { key: 'search', type: 'search', label: 'Buscar lugar', placeholder: 'Nombre' },
    {
      key: 'status',
      label: 'Estado',
      placeholder: 'Todos',
      options: [
        { value: 'active', label: 'Activos' },
        { value: 'inactive', label: 'Desactivados' },
      ],
    },
  ];

  protected readonly columns = computed<readonly DataTableColumn<FacilityApiDto>[]>(() => [
    { key: 'name', header: 'Nombre', cell: this.nameCell(), unlabeledOnMobile: true },
    { key: 'capacity', header: 'Capacidad', cell: this.capacityCell() },
    {
      key: 'actions',
      header: 'Acciones',
      cell: this.actionsCell(),
      align: 'end',
      pinned: true,
      unlabeledOnMobile: true,
    },
  ]);

  protected readonly visible = computed(() => {
    const { search = '', status = '' } = this.filterValues();
    return this.facilities().filter(
      (facility) =>
        matchesSearch(facility.name, search) &&
        (!status || facility.isActive === (status === 'active')),
    );
  });

  protected readonly trackFacility = (facility: FacilityApiDto): number => facility.id;

  constructor() {
    this.load();
  }

  /** Carga los lugares, también los desactivados. */
  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.service
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (facilities) => {
          this.facilities.set(facilities);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(problemDetailMessage(error, 'Intenta de nuevo en unos minutos.'));
        },
      });
  }

  /**
   * Abre el formulario.
   *
   * @param facility - Lugar a editar; `null` para registrar uno.
   */
  protected openForm(facility: FacilityApiDto | null): void {
    this.editing.set(facility);
    this.formOpen.set(true);
  }

  protected onSaved(facility: UpdatedFacilityApiDto): void {
    this.formOpen.set(false);
    this.replace(facility);
    this.toasts.success(`Lugar «${facility.name}» guardado.`);
  }

  /**
   * Desactiva o reactiva un lugar; se puede revertir, así que no pide confirmación.
   *
   * @param facility - Lugar elegido.
   */
  protected toggle(facility: FacilityApiDto): void {
    if (this.busyIds().has(facility.id)) {
      return;
    }
    this.busyIds.update((ids) => new Set(ids).add(facility.id));
    this.service
      .update(facility.id, {
        name: facility.name,
        capacity: facility.capacity,
        isActive: !facility.isActive,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.endToggle(facility.id);
          this.replace(updated);
          this.toasts.success(
            updated.isActive
              ? `«${updated.name}» vuelve a estar disponible al programar.`
              : `«${updated.name}» ya no se ofrece al programar. Las sesiones que lo usan no cambian.`,
          );
        },
        error: (error: unknown) => {
          this.endToggle(facility.id);
          this.toasts.error(problemDetailMessage(error, 'No se pudo cambiar el lugar.'));
        },
      });
  }

  protected remove(): void {
    const facility = this.deleting();
    if (!facility || this.removing()) {
      return;
    }
    this.removing.set(true);
    this.service
      .remove(facility.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.removing.set(false);
          this.deleting.set(null);
          this.facilities.update((items) => items.filter((item) => item.id !== facility.id));
          this.toasts.success(`Lugar «${facility.name}» eliminado.`);
        },
        error: (error: unknown) => {
          this.removing.set(false);
          this.deleting.set(null);
          this.toasts.error(problemDetailMessage(error, 'No se pudo eliminar el lugar.'));
          this.load();
        },
      });
  }

  private endToggle(id: number): void {
    this.busyIds.update((ids) => new Set([...ids].filter((item) => item !== id)));
  }

  private replace(facility: UpdatedFacilityApiDto): void {
    this.exceeding.set(facility.exceedingSessions ?? []);
    this.facilities.update((items) =>
      [...items.filter((item) => item.id !== facility.id), facility].sort((a, b) =>
        a.name.localeCompare(b.name, 'es'),
      ),
    );
  }
}
