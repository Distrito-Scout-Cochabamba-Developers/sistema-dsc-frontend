import { Component, TemplateRef, computed, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { DataTable, type DataTableColumn } from './data-table';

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
}

describe('DataTable (provisional #184)', () => {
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
