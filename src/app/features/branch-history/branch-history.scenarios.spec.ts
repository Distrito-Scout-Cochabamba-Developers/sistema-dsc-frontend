import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { BranchHistoryDto, BranchRecordDto } from './branch-history.models';
import { BranchHistoryPage } from './branch-history-page';

/** Escenarios de aceptación de la historia 3.2 (#169) tal como los ve el dirigente. */

const HISTORY_URL = '/api/v1/me/branch-history';

const BASE: Omit<BranchRecordDto, 'id' | 'branchCode' | 'branchName' | 'startDate'> = {
  scoutGroupId: 1,
  scoutGroupName: 'Tunari',
  positionId: 2,
  positionName: 'Responsable de unidad',
  endDate: null,
  isPrimary: true,
  isCurrent: true,
};

const scouts: BranchRecordDto = {
  ...BASE,
  id: 10,
  branchCode: 'SCOUTS',
  branchName: 'Exploradores',
  startDate: '2020-03-01',
};
const cubs: BranchRecordDto = {
  ...BASE,
  id: 11,
  branchCode: 'CUBS',
  branchName: 'Lobatos',
  startDate: '2015-03-01',
};
const rovers: BranchRecordDto = {
  ...BASE,
  id: 12,
  branchCode: 'ROVERS',
  branchName: 'Rovers',
  startDate: '2024-02-01',
};

describe('Historia 3.2: historial de grupo, rama y cargo', () => {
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

  async function respondHistory(history: BranchHistoryDto): Promise<void> {
    http.expectOne({ method: 'GET', url: HISTORY_URL }).flush(history);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function openPage(history: BranchHistoryDto): Promise<void> {
    fixture.detectChanges();
    await respondHistory(history);
  }

  function click(label: string, scope: Element = root): void {
    const button = Array.from(scope.querySelectorAll<HTMLButtonElement>('button')).find(
      (candidate) => candidate.textContent?.trim() === label,
    );
    expect(button, `botón "${label}"`).toBeDefined();
    button!.click();
    fixture.detectChanges();
  }

  function flushCatalogs(): void {
    http.expectOne('/api/v1/scout-groups').flush([{ id: 1, name: 'Tunari' }]);
    http.expectOne('/api/v1/branches').flush([
      { code: 'CUBS', name: 'Lobatos' },
      { code: 'SCOUTS', name: 'Exploradores' },
      { code: 'VENTURERS', name: 'Pioneros' },
      { code: 'ROVERS', name: 'Rovers' },
    ]);
    http.expectOne('/api/v1/scout-positions').flush([
      {
        id: 2,
        name: 'Responsable de unidad',
        description: 'Incluye manada, tropa, unidad y clan',
      },
    ]);
    fixture.detectChanges();
  }

  function set(selector: string, value: string): void {
    const field = root.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
    field.value = value;
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
    fixture.detectChanges();
  }

  function fillRecord(branchCode: string, startDate: string, endDate = ''): void {
    set('select#branch-record-group', '1');
    set('select#branch-record-branch', branchCode);
    set('select#branch-record-position', '2');
    set('input#branch-record-start', startDate);
    if (endDate) {
      set('input#branch-record-end', endDate);
    }
  }

  async function submitDialog(): Promise<void> {
    root.querySelector('dialog form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function currentBranchCard(): string {
    return root.querySelector('[data-testid="current-branch"]')?.textContent ?? '';
  }

  function highlightedRows(): string[] {
    return Array.from(root.querySelectorAll('tbody tr[data-current-branch="true"]')).map(
      (row) => row.querySelectorAll('td')[1]?.textContent?.trim() ?? '',
    );
  }

  function row(branchName: string): HTMLTableRowElement {
    const found = Array.from(root.querySelectorAll<HTMLTableRowElement>('tbody tr')).find(
      (candidate) => candidate.querySelectorAll('td')[1]?.textContent?.trim() === branchName,
    );
    expect(found, `fila de ${branchName}`).toBeDefined();
    return found!;
  }

  function alerts(): string {
    return Array.from(root.querySelectorAll('[role="alert"]'))
      .map((alert) => alert.textContent ?? '')
      .join(' ');
  }

  it('Escenario 1: Alta de la rama actual', async () => {
    await openPage({ currentBranch: null, records: [] });
    expect(root.querySelector('[data-testid="empty-state"]')).not.toBeNull();

    click('Registrar mi rama actual');
    flushCatalogs();
    fillRecord('SCOUTS', '2020-03-01');
    await submitDialog();

    const create = http.expectOne({ method: 'POST', url: HISTORY_URL });
    expect(create.request.body).toEqual({
      scoutGroupId: 1,
      branchCode: 'SCOUTS',
      positionId: 2,
      startDate: '2020-03-01',
      endDate: null,
      isPrimary: true,
    });
    create.flush(scouts, { status: 201, statusText: 'Created' });
    await fixture.whenStable();
    await respondHistory({
      currentBranch: { code: 'SCOUTS', name: 'Exploradores' },
      records: [scouts],
    });

    expect(root.querySelector('dialog')).toBeNull();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Registro agregado.');
    expect(currentBranchCard()).toContain('Rama actual');
    expect(currentBranchCard()).toContain('Exploradores');
    expect(highlightedRows()).toEqual(['Exploradores']);
    expect(row('Exploradores').textContent).toContain('Vigente');
  });

  it('Escenario 2: Cambio de rama', async () => {
    await openPage({ currentBranch: { code: 'CUBS', name: 'Lobatos' }, records: [cubs] });
    expect(currentBranchCard()).toContain('Lobatos');

    click('Cerrar', row('Lobatos'));
    flushCatalogs();
    set('input#branch-record-end', '2024-01-31');
    await submitDialog();
    const close = http.expectOne({ method: 'POST', url: `${HISTORY_URL}/11/close` });
    expect(close.request.body).toEqual({ endDate: '2024-01-31' });
    const closedCubs = { ...cubs, endDate: '2024-01-31', isCurrent: false };
    close.flush(closedCubs);
    await fixture.whenStable();
    await respondHistory({ currentBranch: null, records: [closedCubs] });
    expect(root.querySelector('[role="status"]')?.textContent).toContain(
      'Registro cerrado. Si cambiaste de rama, agrega el nuevo registro.',
    );

    click('Agregar registro');
    flushCatalogs();
    fillRecord('ROVERS', '2024-02-01');
    await submitDialog();
    const create = http.expectOne({ method: 'POST', url: HISTORY_URL });
    expect(create.request.body).toMatchObject({
      branchCode: 'ROVERS',
      endDate: null,
      isPrimary: true,
    });
    create.flush(rovers, { status: 201, statusText: 'Created' });
    await fixture.whenStable();
    await respondHistory({
      currentBranch: { code: 'ROVERS', name: 'Rovers' },
      records: [rovers, closedCubs],
    });

    expect(currentBranchCard()).toContain('Rovers');
    expect(currentBranchCard()).not.toContain('Lobatos');
    expect(highlightedRows()).toEqual(['Rovers']);
    const pastCubs = row('Lobatos');
    expect(pastCubs.textContent).toContain('31/01/2024');
    expect(pastCubs.textContent).not.toContain('Actual');
  });

  it('Escenario 3: Fechas inválidas', async () => {
    await openPage({ currentBranch: { code: 'SCOUTS', name: 'Exploradores' }, records: [scouts] });

    click('Agregar registro');
    flushCatalogs();
    fillRecord('CUBS', '2018-03-01', '2018-02-28');
    await submitDialog();

    http.expectNone({ method: 'POST', url: HISTORY_URL });
    expect(root.querySelector('dialog')).not.toBeNull();
    expect(alerts()).toContain('La fecha de fin no puede ser anterior a la de inicio.');
    expect(root.querySelector('[role="status"]')).toBeNull();
  });

  it('Escenario 4: Dos registros principales actuales', async () => {
    await openPage({ currentBranch: { code: 'SCOUTS', name: 'Exploradores' }, records: [scouts] });

    click('Agregar registro');
    flushCatalogs();
    fillRecord('ROVERS', '2024-02-01');
    await submitDialog();
    http.expectOne({ method: 'POST', url: HISTORY_URL }).flush(
      {
        type: 'urn:dsc:branch-history:current-primary-exists',
        title: 'Conflict',
        status: 409,
      },
      { status: 409, statusText: 'Conflict' },
    );
    await fixture.whenStable();
    fixture.detectChanges();

    http.expectNone({ method: 'GET', url: HISTORY_URL });
    expect(root.querySelector('dialog')).not.toBeNull();
    expect(alerts()).toContain(
      'Ya tienes un registro principal vigente. Ciérralo antes de registrar otro.',
    );
    expect(currentBranchCard()).toContain('Exploradores');
    expect(highlightedRows()).toEqual(['Exploradores']);
  });
});
