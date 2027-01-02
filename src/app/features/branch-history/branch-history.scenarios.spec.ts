import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { typeDate } from '@shared/components/form-controls/date-picker/date-picker.testing';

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

  function click(testId: string, scope: Element = root): void {
    const button = scope.querySelector<HTMLButtonElement>(`[data-testid="${testId}"] button`);
    expect(button, `botón ${testId}`).not.toBeNull();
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

  function setDate(inputId: string, value: string): void {
    typeDate(root, inputId, value);
    fixture.detectChanges();
  }

  function fillRecord(branchCode: string, startDate: string, endDate = ''): void {
    set('select#branch-record-group', '1');
    set('select#branch-record-branch', branchCode);
    set('select#branch-record-position', '2');
    setDate('branch-record-start', startDate);
    if (endDate) {
      setDate('branch-record-end', endDate);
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
    return Array.from(root.querySelectorAll('[data-testid="data-table-row"][aria-current="true"]')).map(
      (row) => row.querySelectorAll('td')[1]?.textContent?.trim() ?? '',
    );
  }

  function row(branchName: string): HTMLTableRowElement {
    const found = Array.from(root.querySelectorAll<HTMLTableRowElement>('[data-testid="data-table-row"]')).find(
      (candidate) => candidate.querySelectorAll('td')[1]?.textContent?.trim() === branchName,
    );
    expect(found, `fila de ${branchName}`).toBeDefined();
    return found!;
  }

  function alerts(): Element[] {
    return Array.from(root.querySelectorAll('[role="alert"]'));
  }

  function toastKinds(): string[] {
    return TestBed.inject(NotificationToastService)
      .toasts()
      .map((toast) => toast.kind);
  }

  it('Escenario 1: Alta de la rama actual', async () => {
    await openPage({ currentBranch: null, records: [] });
    expect(root.querySelector('[data-testid="empty-state"]')).not.toBeNull();

    click('empty-state-action');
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
    expect(toastKinds()).toEqual(['success']);
    expect(currentBranchCard()).toContain('Exploradores');
    expect(highlightedRows()).toEqual(['Exploradores']);
  });

  it('Escenario 2: Cambio de rama', async () => {
    await openPage({ currentBranch: { code: 'CUBS', name: 'Lobatos' }, records: [cubs] });
    expect(currentBranchCard()).toContain('Lobatos');

    click('close-record', row('Lobatos'));
    flushCatalogs();
    setDate('branch-record-end', '2024-01-31');
    await submitDialog();
    const close = http.expectOne({ method: 'POST', url: `${HISTORY_URL}/11/close` });
    expect(close.request.body).toEqual({ endDate: '2024-01-31' });
    const closedCubs = { ...cubs, endDate: '2024-01-31', isCurrent: false };
    close.flush(closedCubs);
    await fixture.whenStable();
    await respondHistory({ currentBranch: null, records: [closedCubs] });
    expect(toastKinds()).toEqual(['success']);

    click('add-record');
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
    expect(pastCubs.textContent).toContain('mié 31/01/24');
  });

  it('Escenario 3: Fechas inválidas', async () => {
    await openPage({ currentBranch: { code: 'SCOUTS', name: 'Exploradores' }, records: [scouts] });

    click('add-record');
    flushCatalogs();
    fillRecord('CUBS', '2018-03-01', '2018-02-28');
    await submitDialog();

    http.expectNone({ method: 'POST', url: HISTORY_URL });
    expect(root.querySelector('dialog')).not.toBeNull();
    expect(alerts().length).toBeGreaterThan(0);
    expect(toastKinds()).toEqual([]);
  });

  it('Escenario 4: Dos registros principales actuales', async () => {
    await openPage({ currentBranch: { code: 'SCOUTS', name: 'Exploradores' }, records: [scouts] });

    click('add-record');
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
    expect(alerts().length).toBeGreaterThan(0);
    expect(toastKinds()).toEqual([]);
    expect(currentBranchCard()).toContain('Exploradores');
    expect(highlightedRows()).toEqual(['Exploradores']);
  });
});
