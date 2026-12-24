import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  SelectComponent,
  type SelectOption,
} from '@shared/components/form-controls/select/select.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';

let nextFilterBarId = 0;

/** Definición de un filtro de selección en {@link FilterBar}. */
export interface SelectFilterDefinition {
  /** Clave del filtro en el objeto emitido por `filterChange`. */
  readonly key: string;
  /** Etiqueta visible del selector. */
  readonly label: string;
  /** Tipo de control; por defecto `'select'`. */
  readonly type?: 'select';
  /** Opciones disponibles en el selector. */
  readonly options: readonly SelectOption[];
  /** Texto de la opción vacía (p. ej. "Todos"). */
  readonly placeholder?: string;
}

/** Definición de un filtro de búsqueda de texto en {@link FilterBar}. */
export interface SearchFilterDefinition {
  /** Clave del filtro en el objeto emitido por `filterChange`. */
  readonly key: string;
  /** Etiqueta visible del campo de búsqueda. */
  readonly label: string;
  /** Tipo de control de búsqueda. */
  readonly type: 'search';
  /** Texto guía dentro del campo. */
  readonly placeholder?: string;
}

/** Definición de un filtro configurable en {@link FilterBar}. */
export type FilterDefinition = SelectFilterDefinition | SearchFilterDefinition;

/** Mapa inmutable de valores activos (`clave → valor`). */
export type FilterValues = Readonly<Record<string, string>>;

function buildInitialState(
  filters: readonly FilterDefinition[],
  initial: FilterValues,
): Record<string, string> {
  const state: Record<string, string> = {};
  for (const filter of filters) {
    state[filter.key] = initial[filter.key] ?? '';
  }
  return state;
}

/**
 * Barra responsive de filtros combinables (selectores y búsqueda) con botón para limpiar
 * y salida única del objeto de filtros (presentational).
 *
 * @remarks
 * No realiza llamadas HTTP ni gestiona la URL: emite el objeto completo de filtros en
 * `filterChange` ante cada cambio o reinicio.
 *
 * @example
 * <app-filter-bar [filters]="filters" (filterChange)="onFilterChange($event)" />
 */
@Component({
  selector: 'app-filter-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, SelectComponent, TextFieldComponent],
  host: { class: 'block' },
  template: `
    <form
      role="search"
      [attr.aria-label]="ariaLabel()"
      class="rounded-2xl border border-dsc-border bg-dsc-background p-4"
      (submit)="$event.preventDefault()"
    >
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
        @for (filter of filters(); track filter.key) {
          <div
            data-testid="filter-bar-control"
            [attr.data-filter-key]="filter.key"
            [class]="filter.type === 'search' ? 'w-full sm:col-span-2 lg:min-w-56 lg:flex-[1.4]' : 'w-full lg:min-w-44 lg:flex-1'"
          >
            @if (filter.type === 'search') {
              <app-text-field
                type="search"
                leadingIcon="search"
                [inputId]="controlId(filter.key)"
                [label]="filter.label"
                [placeholder]="filter.placeholder ?? 'Buscar…'"
                [value]="valueOf(filter.key)"
                (valueChange)="onSearchChange(filter.key, $event)"
              />
            } @else {
              <app-select
                [inputId]="controlId(filter.key)"
                [label]="filter.label"
                [options]="optionsByKey()[filter.key] ?? []"
                [placeholder]="filter.placeholder ?? 'Todos'"
                [allowEmpty]="true"
                [value]="valueOf(filter.key)"
                (valueChange)="onSelectChange(filter.key, $event)"
              />
            }
          </div>
        }

        <div class="flex items-end sm:col-span-2 lg:col-span-1 lg:shrink-0">
          <app-button
            data-testid="filter-bar-clear"
            variant="outline"
            size="md"
            [disabled]="!hasActiveFilters()"
            (clicked)="clear()"
          >
            {{ clearLabel() }}
          </app-button>
        </div>
      </div>
    </form>
  `,
})
export class FilterBar {
  /** Definición ordenada de los filtros a mostrar. */
  readonly filters = input.required<readonly FilterDefinition[]>();

  /** Valores iniciales opcionales por clave de filtro. */
  readonly initialValues = input<FilterValues>({});

  /** Pausa en milisegundos antes de emitir cambios de búsqueda (`0` emite de inmediato). */
  readonly searchDebounceMs = input<number>(0);

  /** Etiqueta del botón para limpiar todos los filtros. */
  readonly clearLabel = input<string>('Limpiar filtros');

  /** Nombre accesible de la región de búsqueda. */
  readonly ariaLabel = input<string>('Filtros');

  /** Emite el objeto combinado con el valor vigente de todos los filtros. */
  readonly filterChange = output<FilterValues>();

  private readonly idPrefix = `app-filter-bar-${nextFilterBarId++}`;
  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly values = linkedSignal<
    { readonly filters: readonly FilterDefinition[]; readonly initial: FilterValues },
    Record<string, string>
  >({
    source: () => ({ filters: this.filters(), initial: this.initialValues() }),
    computation: ({ filters, initial }) => buildInitialState(filters, initial),
  });

  protected readonly optionsByKey = computed<Readonly<Record<string, SelectOption[]>>>(() => {
    const map: Record<string, SelectOption[]> = {};
    for (const filter of this.filters()) {
      if (filter.type !== 'search') {
        map[filter.key] = [...filter.options];
      }
    }
    return map;
  });

  protected readonly hasActiveFilters = computed(() =>
    Object.values(this.values()).some((value) => value.trim().length > 0),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.searchTimer));
  }

  protected controlId(key: string): string {
    return `${this.idPrefix}-${key}`;
  }

  protected valueOf(key: string): string {
    return this.values()[key] ?? '';
  }

  protected onSelectChange(key: string, value: string): void {
    clearTimeout(this.searchTimer);
    const next = { ...this.values(), [key]: value };
    this.values.set(next);
    this.filterChange.emit(next);
  }

  protected onSearchChange(key: string, value: string): void {
    const next = { ...this.values(), [key]: value };
    this.values.set(next);
    clearTimeout(this.searchTimer);
    const delay = this.searchDebounceMs();
    if (delay > 0) {
      this.searchTimer = setTimeout(() => {
        this.filterChange.emit({ ...this.values() });
      }, delay);
    } else {
      this.filterChange.emit(next);
    }
  }

  protected clear(): void {
    clearTimeout(this.searchTimer);
    const cleared = buildInitialState(this.filters(), {});
    this.values.set(cleared);
    this.filterChange.emit(cleared);
  }
}
