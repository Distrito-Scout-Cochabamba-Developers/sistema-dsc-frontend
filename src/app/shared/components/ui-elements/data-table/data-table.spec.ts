import { Component, TemplateRef, computed, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DataTable, type DataTableColumn, type DataTableSort } from './data-table';

interface Row {
  readonly id: number;
  readonly name: string;
  readonly score: number;
}

@Component({
  imports: [DataTable],
  template: `
    <app-data-table
      caption="Filas"
      emptyTitle="Sin filas"
      [columns]="columns()"
      [rows]="rows()"
      [loading]="loading()"
      [trackBy]="trackById"
      [isCurrent]="isCurrent"
    />
    <ng-template #scoreCell let-row>
      <strong data-testid="score-cell">{{ row.score * 10 }}</strong>
    </ng-template>
  `,
})
class HostComponent {
  readonly scoreCell = viewChild.required<TemplateRef<{ $implicit: Row }>>('scoreCell');
  readonly columns = computed<readonly DataTableColumn<Row>[]>(() => [
    { key: 'name', header: 'Nombre' },
    { key: 'score', header: 'Puntaje', align: 'end', cell: this.scoreCell() },
  ]);
  readonly rows = signal<readonly Row[]>([]);
  readonly loading = signal(false);
  readonly trackById = (row: Row): number => row.id;
  readonly isCurrent = (row: Row): boolean => row.id === 2;
}

describe('DataTable', () => {
  function render(rows: readonly Row[], loading = false): HTMLElement {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.rows.set(rows);
    fixture.componentInstance.loading.set(loading);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('pinta una fila por elemento con el valor de cada columna', () => {
    const root = render([
      { id: 1, name: 'Ana', score: 3 },
      { id: 2, name: 'Luis', score: 5 },
    ]);

    const rows = root.querySelectorAll('[data-testid="data-table-row"]');
    expect(rows).toHaveLength(2);
    expect(rows[1]!.querySelector('[data-column="name"]')?.textContent).toContain('Luis');
  });

  it('señala la fila actual y solo esa', () => {
    const root = render([
      { id: 1, name: 'Ana', score: 3 },
      { id: 2, name: 'Luis', score: 5 },
    ]);

    const rows = Array.from(root.querySelectorAll('[data-testid="data-table-row"]'));
    expect(rows.map((row) => row.getAttribute('aria-current'))).toEqual([null, 'true']);
  });

  it('usa la plantilla de celda de la columna cuando existe', () => {
    const root = render([{ id: 1, name: 'Ana', score: 3 }]);

    expect(root.querySelector('[data-testid="score-cell"]')?.textContent?.trim()).toBe('30');
  });

  it('cada celda lleva la cabecera de su columna para la vista de tarjetas en móvil', () => {
    const root = render([{ id: 1, name: 'Ana', score: 3 }]);

    expect(root.querySelector('[data-column="score"]')?.getAttribute('data-label')).toBe('Puntaje');
  });

  it('conserva la semántica de tabla aunque en móvil se pinte como tarjetas', () => {
    const root = render([{ id: 1, name: 'Ana', score: 3 }]);

    expect(root.querySelector('[role="table"]')).not.toBeNull();
    const row = root.querySelector('[data-testid="data-table-row"]');
    expect(row?.getAttribute('role')).toBe('row');
    expect(row?.querySelectorAll('[role="cell"]')).toHaveLength(2);
    expect(root.querySelectorAll('[role="columnheader"]')).toHaveLength(2);
  });

  it('muestra el estado vacío sin filas', () => {
    const root = render([]);

    expect(root.querySelector('[data-testid="empty-state"]')).not.toBeNull();
    expect(root.querySelector('table')).toBeNull();
  });

  it('muestra la carga en lugar de la tabla mientras carga', () => {
    const root = render([], true);

    expect(root.querySelector('[data-testid="skeleton"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="empty-state"]')).toBeNull();
  });
});

interface Loan {
  readonly id: number;
  readonly name: string;
  readonly score: number | null;
  readonly day: string | null;
}

const LOANS: readonly Loan[] = [
  { id: 1, name: 'Zulma', score: 10, day: '2026-12-06T02:00:00Z' },
  { id: 2, name: 'Álvaro', score: null, day: null },
  { id: 3, name: 'Nora', score: 9, day: '2026-12-05T23:00:00-04:00' },
  { id: 4, name: 'Ñusta', score: 100, day: '2025-01-31T12:00:00Z' },
  { id: 5, name: 'Beto', score: -1, day: '2026-02-01T12:00:00Z' },
];

@Component({
  imports: [DataTable],
  template: `
    <app-data-table
      caption="Préstamos"
      [columns]="columns"
      [rows]="rows()"
      [trackBy]="trackById"
      (sortChange)="sorts.push($event)"
    />
  `,
})
class SortHostComponent {
  readonly columns: readonly DataTableColumn<Loan>[] = [
    { key: 'name', header: 'Nombre', sortable: true },
    { key: 'score', header: 'Puntaje', sortable: true },
    { key: 'day', header: 'Fecha', sortable: true },
    {
      key: 'due',
      header: 'Entrega',
      sortable: true,
      sortValue: (row) => row.day && new Date(row.day),
    },
    { key: 'id', header: 'Código' },
  ];
  readonly rows = signal(LOANS);
  readonly trackById = (row: Loan): number => row.id;
  readonly sorts: DataTableSort[] = [];
}

describe('DataTable: orden por columna', () => {
  let fixture: ComponentFixture<SortHostComponent>;
  let root: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(SortHostComponent);
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;
  });

  const ids = (): number[] =>
    Array.from(root.querySelectorAll('[data-testid="data-table-row"] [data-column="id"]')).map(
      (cell) => Number(cell.textContent),
    );

  const header = (key: string): HTMLElement =>
    root.querySelector<HTMLElement>(`[role="columnheader"][data-sort-column="${key}"]`)!;

  function clickHeader(key: string): void {
    header(key).querySelector('button')!.click();
    fixture.detectChanges();
  }

  it('respeta el orden recibido hasta que se elige una columna', () => {
    expect(ids()).toEqual([1, 2, 3, 4, 5]);
  });

  it.each([
    { key: 'name', kind: 'textos en español', asc: [2, 5, 3, 4, 1], desc: [1, 4, 3, 5, 2] },
    { key: 'score', kind: 'números', asc: [5, 3, 1, 4, 2], desc: [4, 1, 3, 5, 2] },
    { key: 'day', kind: 'fechas ISO', asc: [4, 5, 1, 3, 2], desc: [3, 1, 5, 4, 2] },
    { key: 'due', kind: 'fechas de sortValue', asc: [4, 5, 1, 3, 2], desc: [3, 1, 5, 4, 2] },
  ])('ordena $kind y deja al final las filas sin valor', ({ key, asc, desc }) => {
    clickHeader(key);
    expect(ids()).toEqual(asc);

    clickHeader(key);
    expect(ids()).toEqual(desc);
  });

  it('emite la clave y la dirección, y empieza ascendente al cambiar de columna', () => {
    clickHeader('name');
    clickHeader('name');
    clickHeader('score');

    expect(fixture.componentInstance.sorts).toEqual([
      { key: 'name', direction: 'asc' },
      { key: 'name', direction: 'desc' },
      { key: 'score', direction: 'asc' },
    ]);
  });

  it('comunica el sentido con aria-sort solo en la columna ordenada', () => {
    clickHeader('name');
    expect(header('name').getAttribute('aria-sort')).toBe('ascending');
    expect(header('score').getAttribute('aria-sort')).toBe('none');

    clickHeader('name');
    expect(header('name').getAttribute('aria-sort')).toBe('descending');
  });

  it('no ofrece ordenar las columnas que no lo permiten', () => {
    const headers = Array.from(root.querySelectorAll('[role="columnheader"]'));

    expect(headers.at(-1)!.querySelector('button')).toBeNull();
    expect(headers.at(-1)!.hasAttribute('aria-sort')).toBe(false);
  });

  it('no modifica la lista recibida y mantiene el orden con filas nuevas', () => {
    const before = [...LOANS];
    clickHeader('score');
    expect(LOANS).toEqual(before);

    fixture.componentInstance.rows.set([...LOANS, { id: 6, name: 'Eva', score: 50, day: null }]);
    fixture.detectChanges();
    expect(ids()).toEqual([5, 3, 1, 6, 4, 2]);
  });

  it('en móvil permite elegir la columna y cambiar el sentido', () => {
    const control = root.querySelector('[data-testid="data-table-mobile-sort"]')!;
    const select = control.querySelector('select')!;
    const direction = control.querySelector('button')!;
    expect(direction.disabled).toBe(true);

    select.value = 'score';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(ids()).toEqual([5, 3, 1, 4, 2]);

    direction.click();
    fixture.detectChanges();
    expect(ids()).toEqual([4, 1, 3, 5, 2]);
    expect(fixture.componentInstance.sorts).toEqual([
      { key: 'score', direction: 'asc' },
      { key: 'score', direction: 'desc' },
    ]);
  });
});

describe('DataTable: sin columnas ordenables', () => {
  it('no muestra controles de orden', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.rows.set([{ id: 1, name: 'Ana', score: 3 }]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('[data-testid="data-table-mobile-sort"]')).toBeNull();
    expect(root.querySelector('button')).toBeNull();
  });
});

@Component({
  imports: [DataTable],
  template: `
    <app-data-table
      caption="Filas"
      [columns]="columns"
      [rows]="rows()"
      [trackBy]="trackById"
      [loading]="loading()"
      [selectable]="selectable()"
      [rowLabel]="rowLabel()"
      (selectionChange)="onSelection($event)"
    />
  `,
})
class SelectionHostComponent {
  readonly columns: readonly DataTableColumn<Row>[] = [
    { key: 'name', header: 'Nombre', sortable: true },
    { key: 'score', header: 'Puntaje' },
  ];
  readonly rows = signal<readonly Row[]>([
    { id: 1, name: 'Ana', score: 3 },
    { id: 2, name: 'Luis', score: 5 },
    { id: 3, name: 'Zoe', score: 7 },
  ]);
  readonly loading = signal(false);
  readonly selectable = signal(true);
  readonly rowLabel = signal<((row: Row) => string) | undefined>(undefined);
  readonly trackById = (row: Row): number => row.id;
  readonly selections: string[][] = [];

  onSelection(rows: readonly Row[]): void {
    this.selections.push(rows.map((row) => row.name));
  }
}

describe('DataTable: selección de filas', () => {
  let fixture: ComponentFixture<SelectionHostComponent>;
  let host: SelectionHostComponent;
  let root: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(SelectionHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;
  });

  const rowOf = (name: string): Element =>
    Array.from(root.querySelectorAll('[data-testid="data-table-row"]')).find(
      (row) => row.querySelector('[data-column="name"]')!.textContent!.trim() === name,
    )!;

  const checkbox = (name: string): HTMLInputElement =>
    rowOf(name).querySelector<HTMLInputElement>('input[type="checkbox"]')!;

  const checkedNames = (): string[] =>
    Array.from(root.querySelectorAll('[data-testid="data-table-row"]'))
      .filter((row) => row.querySelector('input')?.checked)
      .map((row) => row.querySelector('[data-column="name"]')!.textContent!.trim());

  function toggle(name: string): void {
    checkbox(name).click();
    fixture.detectChanges();
  }

  function sortByName(): void {
    root.querySelector<HTMLButtonElement>('[data-sort-column="name"] button')!.click();
    fixture.detectChanges();
  }

  it('conserva los dos registros marcados al invertir el orden y emite al quitar uno', () => {
    toggle('Ana');
    toggle('Luis');
    sortByName();
    sortByName();

    expect(root.querySelector('[data-column="name"]')!.textContent!.trim()).toBe('Zoe');
    expect(checkedNames()).toEqual(['Luis', 'Ana']);

    toggle('Ana');
    expect(checkedNames()).toEqual(['Luis']);
    expect(host.selections).toEqual([['Ana'], ['Ana', 'Luis'], ['Luis']]);
  });

  it('nombra cada casilla con el dato de su fila', () => {
    expect(checkbox('Ana').labels![0]!.textContent).toContain('Ana');
    expect(checkbox('Zoe').labels![0]!.textContent).toContain('Zoe');

    host.rowLabel.set((row) => `registro ${row.id}`);
    fixture.detectChanges();
    expect(checkbox('Zoe').labels![0]!.textContent).toContain('registro 3');
  });

  it('descarta y notifica los seleccionados que desaparecen de las filas', () => {
    toggle('Ana');
    toggle('Luis');
    const all = host.rows();

    host.rows.set(all.slice(1));
    fixture.detectChanges();
    expect(host.selections.at(-1)).toEqual(['Luis']);

    host.rows.set(all);
    fixture.detectChanges();
    expect(checkedNames()).toEqual(['Luis']);
    expect(host.selections).toHaveLength(3);
  });

  it('conserva la selección cuando una recarga trae los mismos registros', () => {
    toggle('Luis');
    const all = host.rows();

    host.loading.set(true);
    host.rows.set([]);
    fixture.detectChanges();
    host.rows.set(all.map((row) => ({ ...row })));
    host.loading.set(false);
    fixture.detectChanges();

    expect(checkedNames()).toEqual(['Luis']);
    expect(host.selections).toEqual([['Luis']]);
  });

  it('sin selección activa no hay casillas, y al desactivarla se vacía', () => {
    toggle('Ana');

    host.selectable.set(false);
    fixture.detectChanges();

    expect(root.querySelector('input[type="checkbox"]')).toBeNull();
    expect(rowOf('Ana').querySelectorAll('[role="cell"]')).toHaveLength(2);
    expect(host.selections.at(-1)).toEqual([]);
  });
});

describe('DataTable: selección por defecto', () => {
  it('está desactivada', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.rows.set([{ id: 1, name: 'Ana', score: 3 }]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('input')).toBeNull();
  });
});
