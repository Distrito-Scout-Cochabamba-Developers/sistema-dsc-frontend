import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { BranchHistoryDto, BranchRecordDto } from './branch-history.models';
import { BranchHistoryPage } from './branch-history-page';

const HISTORY_URL = '/api/v1/me/branch-history';

const currentRecord: BranchRecordDto = {
  id: 7,
  scoutGroupId: 1,
  scoutGroupName: 'Grupo Scout Tunari',
  branchCode: 'SCOUTS',
  branchName: 'Exploradores',
  positionId: 2,
  positionName: 'Responsable de unidad',
  startDate: '2024-03-01',
  endDate: null,
  isPrimary: true,
  isCurrent: true,
};

const closedRecord: BranchRecordDto = {
  id: 3,
  scoutGroupId: 4,
  scoutGroupName: 'Grupo Scout Illimani',
  branchCode: 'CUBS',
  branchName: 'Lobatos',
  positionId: 5,
  positionName: 'Asistente de unidad',
  startDate: '2019-02-15',
  endDate: '2023-12-31',
  isPrimary: false,
  isCurrent: false,
};

const history: BranchHistoryDto = {
  currentBranch: { code: 'SCOUTS', name: 'Exploradores' },
  records: [currentRecord, closedRecord],
};

describe('BranchHistoryPage', () => {
  let fixture: ComponentFixture<BranchHistoryPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BranchHistoryPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(BranchHistoryPage);
    http = TestBed.inject(HttpTestingController);
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => http.verify());

  async function load(response: BranchHistoryDto): Promise<void> {
    fixture.detectChanges();
    http.expectOne(HISTORY_URL).flush(response);
    await fixture.whenStable();
  }

  function flushCatalogs(): void {
    http.expectOne('/api/v1/scout-groups').flush([{ id: 1, name: 'Grupo Scout Tunari' }]);
    http.expectOne('/api/v1/branches').flush([{ code: 'SCOUTS', name: 'Exploradores' }]);
    http.expectOne('/api/v1/scout-positions').flush([
      {
        id: 2,
        name: 'Responsable de unidad',
        description: 'Incluye manada, tropa, unidad y clan',
      },
    ]);
    fixture.detectChanges();
  }

  function rows(): HTMLTableRowElement[] {
    return Array.from(root.querySelectorAll<HTMLTableRowElement>('[data-testid="data-table-row"]'));
  }

  function cellTexts(row: HTMLTableRowElement): string[] {
    return Array.from(row.querySelectorAll('td')).map((td) => td.textContent?.trim() ?? '');
  }

  it('muestra cada registro con grupo scout, rama, cargo y fechas', async () => {
    await load(history);

    expect(rows()).toHaveLength(2);
    expect(cellTexts(rows()[1]!).slice(0, 5)).toEqual([
      'Grupo Scout Illimani',
      'Lobatos',
      'Asistente de unidad',
      'vie 15/02/19',
      'dom 31/12/23',
    ]);
  });

  it('en móvil apila cada registro con la etiqueta de su columna en cada celda', async () => {
    await load(history);

    const labels = Array.from(rows()[0]!.querySelectorAll('td'))
      .slice(0, 6)
      .map((td) => td.getAttribute('data-label'));
    expect(labels.every((label) => !!label)).toBe(true);
    expect(root.querySelector('.overflow-x-auto')).toBeNull();
  });

  function buttonsIn(element: Element, testId: string): HTMLButtonElement[] {
    return Array.from(
      element.querySelectorAll<HTMLButtonElement>(`[data-testid="${testId}"] button`),
    );
  }

  function statuses(element: Element): (string | null)[] {
    return Array.from(element.querySelectorAll('[data-testid="status-badge"]')).map((badge) =>
      badge.getAttribute('data-status'),
    );
  }

  it('marca el registro actual y el principal, y destaca la rama actual', async () => {
    await load(history);

    expect(root.querySelector('[data-testid="current-branch"]')?.textContent).toContain(
      'Exploradores',
    );
    const [current, closed] = rows();
    expect(current!.getAttribute('aria-current')).toBe('true');
    expect(statuses(current!)).toEqual(['CURRENT', 'PRIMARY']);
    expect(closed!.getAttribute('aria-current')).toBeNull();
    expect(statuses(closed!)).toEqual([]);
  });

  it('sin registro principal vigente lo indica en lugar de una rama actual', async () => {
    await load({ currentBranch: null, records: [closedRecord] });

    expect(root.querySelector('[data-testid="current-branch"]')?.textContent).not.toContain(
      closedRecord.branchName,
    );
  });

  it('sin registros muestra el estado vacío con el llamado a registrar la rama actual', async () => {
    await load({ currentBranch: null, records: [] });

    const empty = root.querySelector('[data-testid="empty-state"]')!;
    expect(root.querySelector('table')).toBeNull();

    buttonsIn(empty, 'empty-state-action')[0]!.click();
    expect(fixture.componentInstance.dialogRequest()).toEqual({ mode: 'create' });
    fixture.detectChanges();
    flushCatalogs();
  });

  it('Agregar, Editar y Cerrar abren el diálogo de registro con su acción', async () => {
    await load(history);
    const page = fixture.componentInstance;
    const [current, closed] = rows();

    buttonsIn(root, 'add-record')[0]!.click();
    expect(page.dialogRequest()).toEqual({ mode: 'create' });

    buttonsIn(closed!, 'edit-record')[0]!.click();
    expect(page.dialogRequest()).toEqual({ mode: 'edit', record: closedRecord });

    buttonsIn(current!, 'close-record')[0]!.click();
    expect(page.dialogRequest()).toEqual({ mode: 'close', record: currentRecord });

    expect(buttonsIn(closed!, 'close-record')).toHaveLength(0);
    fixture.detectChanges();
    flushCatalogs();
  });

  it('al cerrar el diálogo tras guardar, recarga la lista', async () => {
    await load({ currentBranch: null, records: [] });
    const page = fixture.componentInstance;
    page.openDialog('create');

    page.onDialogClosed(true);
    http.expectOne(HISTORY_URL).flush(history);
    await fixture.whenStable();

    expect(page.dialogRequest()).toBeNull();
    expect(rows()).toHaveLength(2);
  });

  it('al cancelar el diálogo no recarga', async () => {
    await load(history);
    const page = fixture.componentInstance;
    page.openDialog('edit', closedRecord);

    page.onDialogClosed(false);

    expect(page.dialogRequest()).toBeNull();
    http.expectNone(HISTORY_URL);
  });

  it('si la sesión no corresponde a una persona muestra el error de autorización', async () => {
    fixture.detectChanges();
    http
      .expectOne(HISTORY_URL)
      .flush(
        { type: 'urn:dsc:authorization:forbidden', status: 403 },
        { status: 403, statusText: 'Forbidden' },
      );
    await fixture.whenStable();

    expect(root.querySelector('[role="alert"]')).not.toBeNull();
  });

  describe('con el diálogo de registro', () => {
    it('al cancelar el diálogo lo quita sin recargar', async () => {
      await load(history);

      buttonsIn(rows()[1]!, 'edit-record')[0]!.click();
      fixture.detectChanges();
      flushCatalogs();
      buttonsIn(root.querySelector('dialog')!, 'cancel')[0]!.click();
      fixture.detectChanges();

      expect(root.querySelector('dialog')).toBeNull();
      http.expectNone(HISTORY_URL);
    });
  });
});
