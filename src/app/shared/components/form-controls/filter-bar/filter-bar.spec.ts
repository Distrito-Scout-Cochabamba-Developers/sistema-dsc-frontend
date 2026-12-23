import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { FilterBar, type FilterDefinition, type FilterValues } from './filter-bar';

const FILTERS: readonly FilterDefinition[] = [
  {
    key: 'search',
    type: 'search',
    label: 'Buscar dirigente',
    placeholder: 'Nombre o Carnet de Identidad',
  },
  {
    key: 'branch',
    type: 'select',
    label: 'Rama',
    placeholder: 'Todas las ramas',
    options: [
      { value: 'CUBS', label: 'Lobatos' },
      { value: 'SCOUTS', label: 'Exploradores' },
    ],
  },
  {
    key: 'status',
    label: 'Estado',
    placeholder: 'Todos los estados',
    options: [
      { value: 'IN_PROGRESS', label: 'En curso' },
      { value: 'LEVEL_CONFIRMED', label: 'Nivel confirmado' },
    ],
  },
];

function setup(inputs: {
  filters?: readonly FilterDefinition[];
  initialValues?: FilterValues;
  searchDebounceMs?: number;
} = {}) {
  const fixture: ComponentFixture<FilterBar> = TestBed.createComponent(FilterBar);
  fixture.componentRef.setInput('filters', inputs.filters ?? FILTERS);
  if (inputs.initialValues !== undefined) {
    fixture.componentRef.setInput('initialValues', inputs.initialValues);
  }
  if (inputs.searchDebounceMs !== undefined) {
    fixture.componentRef.setInput('searchDebounceMs', inputs.searchDebounceMs);
  }
  const emitted: FilterValues[] = [];
  fixture.componentInstance.filterChange.subscribe((values) => emitted.push(values));
  fixture.detectChanges();
  return { fixture, root: fixture.nativeElement as HTMLElement, emitted };
}

function selectByKey(root: HTMLElement, key: string): HTMLSelectElement {
  return root.querySelector<HTMLSelectElement>(
    `[data-testid="filter-bar-control"][data-filter-key="${key}"] select`,
  )!;
}

function searchByKey(root: HTMLElement, key: string): HTMLInputElement {
  return root.querySelector<HTMLInputElement>(
    `[data-testid="filter-bar-control"][data-filter-key="${key}"] input`,
  )!;
}

function clearButton(root: HTMLElement): HTMLButtonElement {
  return root.querySelector<HTMLButtonElement>('[data-testid="filter-bar-clear"] button')!;
}

function chooseSelect(fixture: ComponentFixture<FilterBar>, key: string, value: string): void {
  const select = selectByKey(fixture.nativeElement as HTMLElement, key);
  select.value = value;
  select.dispatchEvent(new Event('change'));
  fixture.detectChanges();
}

function typeSearch(fixture: ComponentFixture<FilterBar>, key: string, value: string): void {
  const input = searchByKey(fixture.nativeElement as HTMLElement, key);
  input.value = value;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

describe('FilterBar', () => {
  it('renderiza los controles app-select y búsqueda dentro de una región search', () => {
    const { root } = setup();

    expect(root.querySelector('[role="search"]')).not.toBeNull();
    expect(root.querySelectorAll('app-select')).toHaveLength(2);
    expect(root.querySelectorAll('app-text-field')).toHaveLength(1);
    expect(searchByKey(root, 'search').type).toBe('search');
    expect(clearButton(root).disabled).toBe(true);
  });

  it('emite el objeto combinado al cambiar selects y búsqueda', () => {
    const { fixture, root, emitted } = setup();

    chooseSelect(fixture, 'branch', 'SCOUTS');
    expect(emitted.at(-1)).toEqual({ search: '', branch: 'SCOUTS', status: '' });

    chooseSelect(fixture, 'status', 'IN_PROGRESS');
    expect(emitted.at(-1)).toEqual({ search: '', branch: 'SCOUTS', status: 'IN_PROGRESS' });

    typeSearch(fixture, 'search', 'Ana');
    expect(emitted.at(-1)).toEqual({ search: 'Ana', branch: 'SCOUTS', status: 'IN_PROGRESS' });
    expect(clearButton(root).disabled).toBe(false);
  });

  it('el botón limpiar reinicia todos los filtros y emite el estado vacío', () => {
    const { fixture, root, emitted } = setup({
      initialValues: { branch: 'CUBS', search: 'Luis' },
    });

    expect(selectByKey(root, 'branch').value).toBe('CUBS');
    expect(searchByKey(root, 'search').value).toBe('Luis');
    expect(clearButton(root).disabled).toBe(false);

    clearButton(root).click();
    fixture.detectChanges();

    expect(selectByKey(root, 'branch').value).toBe('');
    expect(selectByKey(root, 'status').value).toBe('');
    expect(searchByKey(root, 'search').value).toBe('');
    expect(clearButton(root).disabled).toBe(true);
    expect(emitted.at(-1)).toEqual({ search: '', branch: '', status: '' });
  });

  it('respeta searchDebounceMs y cancela el temporizador pendiente al limpiar', () => {
    vi.useFakeTimers();
    try {
      const { fixture, root, emitted } = setup({ searchDebounceMs: 250 });

      typeSearch(fixture, 'search', 'Ana');
      expect(emitted).toEqual([]);

      vi.advanceTimersByTime(250);
      expect(emitted).toEqual([{ search: 'Ana', branch: '', status: '' }]);

      typeSearch(fixture, 'search', 'Ana Rojas');
      clearButton(root).click();
      fixture.detectChanges();

      vi.advanceTimersByTime(250);
      expect(emitted.at(-1)).toEqual({ search: '', branch: '', status: '' });
      expect(emitted).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
