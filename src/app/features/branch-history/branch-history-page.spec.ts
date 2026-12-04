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
  positionName: 'Jefe de Tropa',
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
  positionName: 'Asistente de Manada',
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
    http.expectOne('/api/v1/scout-positions').flush([{ id: 2, name: 'Jefe de Tropa' }]);
    fixture.detectChanges();
  }

  function rows(): HTMLTableRowElement[] {
    return Array.from(root.querySelectorAll<HTMLTableRowElement>('tbody tr'));
  }

  function cellTexts(row: HTMLTableRowElement): string[] {
    return Array.from(row.querySelectorAll('td')).map((td) => td.textContent?.trim() ?? '');
  }

  it('muestra cada registro con grupo scout, rama, cargo y fechas', async () => {
    await load(history);

    expect(root.querySelector('h1')?.textContent?.trim()).toBe('Mi historial');
    const headers = Array.from(root.querySelectorAll('thead th')).map((th) => th.textContent?.trim());
    expect(headers.slice(0, 5)).toEqual(['Grupo scout', 'Rama', 'Cargo', 'Inicio', 'Fin']);
    expect(rows()).toHaveLength(2);
    expect(cellTexts(rows()[1]!).slice(0, 5)).toEqual([
      'Grupo Scout Illimani',
      'Lobatos',
      'Asistente de Manada',
      '15/02/2019',
      '31/12/2023',
    ]);
  });

  function buttonsIn(element: Element, label: string): HTMLButtonElement[] {
    return Array.from(element.querySelectorAll<HTMLButtonElement>('button')).filter(
      (button) => button.textContent?.trim() === label,
    );
  }

  it('marca el registro actual y el principal, y destaca la rama actual', async () => {
    await load(history);

    expect(root.querySelector('[data-testid="current-branch"]')?.textContent).toContain('Exploradores');
    const [current, closed] = rows();
    expect(current!.getAttribute('data-current-branch')).toBe('true');
    expect(current!.textContent).toContain('Actual');
    expect(current!.textContent).toContain('Principal');
    expect(cellTexts(current!)[4]).toBe('Vigente');
    expect(closed!.getAttribute('data-current-branch')).toBeNull();
    expect(closed!.textContent).not.toContain('Actual');
    expect(closed!.textContent).not.toContain('Principal');
  });

  it('sin registro principal vigente lo indica en lugar de una rama actual', async () => {
    await load({ currentBranch: null, records: [closedRecord] });

    expect(root.querySelector('[data-testid="current-branch"]')?.textContent).toContain(
      'No tienes un registro principal vigente',
    );
  });

  it('sin registros muestra el estado vacío con el llamado a registrar la rama actual', async () => {
    await load({ currentBranch: null, records: [] });

    const empty = root.querySelector('[data-testid="empty-state"]')!;
    expect(empty.textContent).toContain('Aún no registras tu rama actual');
    expect(root.querySelector('table')).toBeNull();

    buttonsIn(empty, 'Registrar mi rama actual')[0]!.click();
    expect(fixture.componentInstance.dialogRequest()).toEqual({ mode: 'create' });
    fixture.detectChanges();
    flushCatalogs();
  });

  it('Agregar, Editar y Cerrar abren el diálogo de registro con su acción', async () => {
    await load(history);
    const page = fixture.componentInstance;
    const [current, closed] = rows();

    buttonsIn(root, 'Agregar registro')[0]!.click();
    expect(page.dialogRequest()).toEqual({ mode: 'create' });

    buttonsIn(closed!, 'Editar')[0]!.click();
    expect(page.dialogRequest()).toEqual({ mode: 'edit', record: closedRecord });

    buttonsIn(current!, 'Cerrar')[0]!.click();
    expect(page.dialogRequest()).toEqual({ mode: 'close', record: currentRecord });

    expect(buttonsIn(closed!, 'Cerrar')).toHaveLength(0);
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

    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'No tienes autorización para ver o modificar este historial de rama.',
    );
  });

  describe('con el diálogo de registro', () => {
    function setField(selector: string, value: string, event: string): void {
      const field = root.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(event));
      fixture.detectChanges();
    }

    async function submitDialog(): Promise<void> {
      root.querySelector('dialog form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();
    }

    it('al registrar la rama actual muestra el aviso de éxito y recarga la lista', async () => {
      await load({ currentBranch: null, records: [] });

      buttonsIn(root, 'Registrar mi rama actual')[0]!.click();
      fixture.detectChanges();
      flushCatalogs();
      setField('select#branch-record-group', '1', 'change');
      setField('select#branch-record-branch', 'SCOUTS', 'change');
      setField('select#branch-record-position', '2', 'change');
      setField('input#branch-record-start', '2024-03-01', 'input');
      await submitDialog();

      http.expectOne({ method: 'POST', url: HISTORY_URL }).flush(currentRecord);
      await fixture.whenStable();
      http.expectOne({ method: 'GET', url: HISTORY_URL }).flush(history);
      await fixture.whenStable();

      expect(root.querySelector('dialog')).toBeNull();
      expect(root.querySelector('[role="status"]')?.textContent).toContain('Registro agregado.');
      expect(rows()).toHaveLength(2);
    });

    it('al cerrar el registro vigente avisa cómo registrar la nueva rama', async () => {
      await load(history);

      buttonsIn(rows()[0]!, 'Cerrar')[0]!.click();
      fixture.detectChanges();
      flushCatalogs();
      setField('input#branch-record-end', '2025-06-30', 'input');
      await submitDialog();

      http
        .expectOne(`${HISTORY_URL}/7/close`)
        .flush({ ...currentRecord, endDate: '2025-06-30', isCurrent: false });
      await fixture.whenStable();
      http.expectOne(HISTORY_URL).flush(history);
      await fixture.whenStable();

      expect(root.querySelector('[role="status"]')?.textContent).toContain(
        'Registro cerrado. Si cambiaste de rama, agrega el nuevo registro.',
      );
    });

    it('al cancelar el diálogo lo quita sin recargar', async () => {
      await load(history);

      buttonsIn(rows()[1]!, 'Editar')[0]!.click();
      fixture.detectChanges();
      flushCatalogs();
      buttonsIn(root.querySelector('dialog')!, 'Cancelar')[0]!.click();
      fixture.detectChanges();

      expect(root.querySelector('dialog')).toBeNull();
      http.expectNone(HISTORY_URL);
    });
  });
});
