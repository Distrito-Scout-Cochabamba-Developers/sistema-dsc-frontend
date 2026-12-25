/**
 * Tabla presentational del catálogo de módulos admin (listado y acciones).
 */
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePencil, lucideTrash2 } from '@ng-icons/lucide';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import {
  FilterBar,
  type FilterDefinition,
  type FilterValues,
} from '@shared/components/form-controls/filter-bar/filter-bar';
import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { matchesSearch } from '@shared/utils/matches-search';

type ModuleCell = TemplateRef<DataTableCellContext<TrainingModuleApiDto>>;

@Component({
  selector: 'app-training-catalog-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIcon,
    ButtonComponent,
    BadgeComponent,
    DataTable,
    EmptyStateComponent,
    FilterBar,
  ],
  providers: [provideIcons({ lucidePencil, lucideTrash2 })],
  templateUrl: './training-catalog-list.html',
})
export class TrainingCatalogList {
  /** Filas del catálogo de módulos. */
  readonly modules = input.required<readonly TrainingModuleApiDto[]>();

  /** Indica si el usuario puede editar o eliminar módulos del catálogo. */
  readonly canManageCatalog = input(true);

  /** Alta de un módulo nuevo. */
  readonly create = output<void>();

  /** Edición de la fila elegida. */
  readonly edit = output<TrainingModuleApiDto>();

  /** Baja de la fila elegida. */
  readonly remove = output<TrainingModuleApiDto>();

  /** Abre el modal de programación (fecha y horas). */
  readonly openSession = output<TrainingModuleApiDto>();

  private readonly nameCell = viewChild.required<ModuleCell>('nameCell');
  private readonly linesCell = viewChild.required<ModuleCell>('linesCell');
  private readonly descriptionCell = viewChild.required<ModuleCell>('descriptionCell');
  private readonly actionsCell = viewChild.required<ModuleCell>('actionsCell');

  protected readonly columns = computed<readonly DataTableColumn<TrainingModuleApiDto>[]>(() => [
    { key: 'name', header: 'Nombre', cell: this.nameCell(), unlabeledOnMobile: true },
    { key: 'lines', header: 'Líneas', cell: this.linesCell() },
    { key: 'description', header: 'Descripción', cell: this.descriptionCell(), unlabeledOnMobile: true },
    {
      key: 'actions',
      header: 'Acciones',
      cell: this.actionsCell(),
      align: 'end',
      pinned: true,
      unlabeledOnMobile: true,
    },
  ]);

  protected readonly trackModule = (module: TrainingModuleApiDto): number => module.id;

  /** Filtros activos; los guarda el padre para que sobrevivan a una recarga. */
  readonly filterValues = model<FilterValues>({});

  protected readonly filters = computed<readonly FilterDefinition[]>(() => {
    const lines = new Map(
      this.modules().flatMap((module) => module.trainingLines.map((line) => [line.code, line.name])),
    );
    return [
      {
        key: 'search',
        type: 'search',
        label: 'Buscar módulo',
        placeholder: 'Nombre o descripción',
      },
      {
        key: 'line',
        label: 'Línea',
        placeholder: 'Todas',
        options: [...lines]
          .map(([code, name]) => ({ value: code, label: `${code} · ${name}` }))
          .sort((a, b) => a.label.localeCompare(b.label, 'es')),
      },
    ];
  });

  protected readonly visibleModules = computed(() => {
    const { search = '', line = '' } = this.filterValues();
    return this.modules().filter(
      (module) =>
        matchesSearch(`${module.name} ${module.description ?? ''}`, search) &&
        (!line || module.trainingLines.some((item) => item.code === line)),
    );
  });
}
