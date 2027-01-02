import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDown, lucideArrowUp, lucideArrowUpDown } from '@ng-icons/lucide';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import {
  SelectComponent,
  type SelectOption,
} from '@shared/components/form-controls/select/select.component';

import { sortRows, type DataTableSort, type DataTableSortValue } from './data-table-sort';

export type { DataTableSort, DataTableSortValue } from './data-table-sort';

/** Contexto de la plantilla de celda: la fila como `$implicit`. */
export interface DataTableCellContext<T> {
  /** Fila que se pinta. */
  readonly $implicit: T;
}

/** Columna de {@link DataTable}. */
export interface DataTableColumn<T = unknown> {
  /** Clave de la columna; sin plantilla, se pinta `row[key]`. */
  readonly key: string;
  /** Cabecera visible; en móvil es la etiqueta de la celda. */
  readonly header: string;
  /** Plantilla de celda opcional. */
  readonly cell?: TemplateRef<DataTableCellContext<T>>;
  /** Alineación del contenido; por defecto `start`. */
  readonly align?: 'start' | 'end';
  /** Fija la columna a la derecha al desplazar la tabla; solo para la última. */
  readonly pinned?: boolean;
  /** En móvil, omite la etiqueta y da a la celda todo el ancho de la tarjeta. */
  readonly unlabeledOnMobile?: boolean;
  /** Permite ordenar las filas por esta columna. */
  readonly sortable?: boolean;
  /** Valor de orden cuando difiere de `row[key]`. */
  readonly sortValue?: (row: T) => DataTableSortValue;
}

const PINNED_CLASS = 'md:sticky md:right-0 md:shadow-[-1px_0_0_var(--color-dsc-border)]';

/**
 * Tabla de datos con columnas configurables, plantillas de celda, carga y estado vacío
 * (presentational). En pantallas pequeñas cada fila se muestra como tarjeta.
 * Ordena en el cliente por las columnas `sortable`, sin modificar `rows`.
 *
 * @remarks
 * Con `selectable`, la selección se identifica por `trackBy`, que debe devolver una clave estable.
 * Un registro seleccionado que ya no está en `rows` sale de la selección y se emite
 * `selectionChange`; mientras `loading` es `true` la selección no cambia.
 *
 * @example
 * <app-data-table caption="Módulos" [columns]="columns" [rows]="rows" emptyTitle="Sin módulos" />
 */
@Component({
  selector: 'app-data-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    NgIcon,
    ButtonComponent,
    EmptyStateComponent,
    SelectComponent,
    SkeletonComponent,
  ],
  providers: [provideIcons({ lucideArrowDown, lucideArrowUp, lucideArrowUpDown })],
  host: { class: 'block' },
  templateUrl: './data-table.html',
})
export class DataTable<T> {
  private static instances = 0;

  protected readonly sortSelectId = `data-table-sort-${++DataTable.instances}`;
  protected readonly pinnedHeaderClass = `${PINNED_CLASS} md:bg-dsc-soft`;
  protected readonly pinnedCellClass = PINNED_CLASS;

  /** Columnas en orden de aparición. */
  readonly columns = input.required<readonly DataTableColumn<T>[]>();

  /** Filas a pintar. */
  readonly rows = input.required<readonly T[]>();

  /** Identidad de cada fila para el `track`; por defecto la propia fila. */
  readonly trackBy = input<(row: T) => unknown>((row: T) => row);

  /** Texto accesible de la tabla (`<caption>` oculto). */
  readonly caption = input.required<string>();

  /** Muestra el marcador de carga en lugar de la tabla. */
  readonly loading = input(false);

  /** Título del estado vacío. */
  readonly emptyTitle = input('Sin registros');

  /** Texto opcional del estado vacío. */
  readonly emptyDescription = input<string>();

  /** Indica la fila vigente: se resalta y lleva `aria-current`. */
  readonly isCurrent = input<(row: T) => boolean>();

  /** Añade una casilla por fila para seleccionar varias. */
  readonly selectable = input(false);

  /** Nombre del registro para su casilla; por defecto, el valor de la primera columna que lo tenga. */
  readonly rowLabel = input<(row: T) => string>();

  /** Filas seleccionadas, en el orden de `rows`, tras cada cambio. */
  readonly selectionChange = output<readonly T[]>();

  /** Orden elegido, tras cada cambio. */
  readonly sortChange = output<DataTableSort>();

  protected readonly sort = signal<DataTableSort | null>(null);

  protected readonly selectedKeys = signal<ReadonlySet<unknown>>(new Set());

  protected readonly sortOptions = computed<SelectOption[]>(() =>
    this.columns()
      .filter((column) => column.sortable)
      .map(({ key, header }) => ({ value: key, label: header })),
  );

  protected readonly visibleRows = computed(() => {
    const sort = this.sort();
    const column = this.columns().find(({ key, sortable }) => sortable && key === sort?.key);
    return sort && column
      ? sortRows(
          this.rows(),
          column.sortValue ?? ((row) => this.valueOf(row, column.key)),
          sort.direction,
        )
      : this.rows();
  });

  constructor() {
    effect(() => {
      if (this.loading()) {
        return;
      }
      const rows = this.selectable() ? this.rows() : [];
      const available = new Set(rows.map((row) => this.trackBy()(row)));
      untracked(() => {
        const kept = [...this.selectedKeys()].filter((key) => available.has(key));
        if (kept.length < this.selectedKeys().size) {
          this.select(new Set(kept));
        }
      });
    });
  }

  /**
   * Marca o desmarca una fila.
   *
   * @param row - Fila.
   */
  protected toggleRow(row: T): void {
    const key = this.trackBy()(row);
    const keys = new Set(this.selectedKeys());
    if (!keys.delete(key)) {
      keys.add(key);
    }
    this.select(keys);
  }

  /**
   * Nombre accesible de la casilla de una fila.
   *
   * @param row - Fila.
   */
  protected labelOf(row: T): string {
    const label = this.rowLabel();
    if (label) {
      return label(row);
    }
    const value = this.columns()
      .map((column) => this.valueOf(row, column.key) ?? column.sortValue?.(row))
      .find((candidate) => typeof candidate === 'string' || typeof candidate === 'number');
    return String(value ?? 'fila');
  }

  private select(keys: ReadonlySet<unknown>): void {
    this.selectedKeys.set(keys);
    this.selectionChange.emit(this.rows().filter((row) => keys.has(this.trackBy()(row))));
  }

  /**
   * Ordena por una columna: ascendente la primera vez y en sentido contrario si ya estaba elegida.
   *
   * @param key - Clave de la columna.
   */
  protected sortBy(key: string): void {
    const current = this.sort();
    const direction = current?.key === key && current.direction === 'asc' ? 'desc' : 'asc';
    const sort: DataTableSort = { key, direction };
    this.sort.set(sort);
    this.sortChange.emit(sort);
  }

  /**
   * Sentido vigente de una columna, o `null` si no ordena la tabla.
   *
   * @param key - Clave de la columna.
   */
  protected directionOf(key: string): DataTableSort['direction'] | null {
    const sort = this.sort();
    return sort?.key === key ? sort.direction : null;
  }

  /**
   * Valor por defecto de una celda sin plantilla.
   *
   * @param row - Fila.
   * @param key - Clave de la columna.
   */
  protected valueOf(row: T, key: string): unknown {
    return (row as Record<string, unknown>)[key];
  }
}
