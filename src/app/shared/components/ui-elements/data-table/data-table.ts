import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, input } from '@angular/core';

import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';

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
}

const PINNED_CLASS = 'md:sticky md:right-0 md:shadow-[-1px_0_0_var(--color-dsc-border)]';

/**
 * Tabla de datos con columnas configurables, plantillas de celda, carga y estado vacío
 * (presentational). En pantallas pequeñas cada fila se muestra como tarjeta.
 *
 * @example
 * <app-data-table caption="Módulos" [columns]="columns" [rows]="rows" emptyTitle="Sin módulos" />
 */
@Component({
  selector: 'app-data-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, EmptyStateComponent, SkeletonComponent],
  host: { class: 'block' },
  templateUrl: './data-table.html',
})
export class DataTable<T> {
  protected readonly pinnedHeaderClass = `${PINNED_CLASS} md:bg-dsc-soft`;
  protected readonly pinnedCellClass = `${PINNED_CLASS} md:bg-dsc-background`;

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
