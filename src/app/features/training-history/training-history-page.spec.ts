import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type {
  TrainingHistoryDto,
  TrainingLevelEntryDto,
  TrainingModuleEntryDto,
} from './training-history.models';
import { TrainingHistoryPage } from './training-history-page';

const MY_HISTORY_URL = '/api/v1/me/training-history';

const presentableModule: TrainingModuleEntryDto = {
  moduleId: 12,
  moduleName: 'Introducción al Programa',
  lineCodes: ['PJ'],
  kind: 'MANDATORY',
  mandatoryForLevelCodes: ['PJ_BASIC'],
  approved: true,
  approvalDate: '2025-03-15',
  presentableToday: true,
  usedInLevels: [],
  reservedForLevelCode: null,
  origin: 'SYSTEM',
  registeredBy: null,
  certificateFileId: null,
};

const expiredManualModule: TrainingModuleEntryDto = {
  moduleId: 18,
  moduleName: 'Gestión de grupos',
  lineCodes: ['GI'],
  kind: 'VOLUNTARY',
  mandatoryForLevelCodes: [],
  approved: true,
  approvalDate: '2023-02-01',
  presentableToday: false,
  usedInLevels: [{ levelCode: 'GI_BASIC', confirmedOn: '2023-06-10' }],
  reservedForLevelCode: null,
  origin: 'MANUAL_REGISTRATION',
  registeredBy: { personId: 7, fullName: 'Luis Paz' },
  certificateFileId: 301,
};

const notApprovedModule: TrainingModuleEntryDto = {
  ...presentableModule,
  moduleId: 14,
  moduleName: 'Métodos',
  approved: false,
  approvalDate: null,
  presentableToday: false,
};

const manualLevel: TrainingLevelEntryDto = {
  levelCode: 'PJ_BASIC',
  levelName: 'Nivel Básico PJ',
  lineCode: 'PJ',
  grantedOn: '2025-08-10',
  grantedAt: '2026-12-06T01:30:00Z',
  origin: 'MANUAL_REGISTRATION',
  grantedBy: { personId: 7, fullName: 'Luis Paz' },
};

const confirmedLevel: TrainingLevelEntryDto = {
  ...manualLevel,
  levelCode: 'PJ_INTERMEDIATE',
  levelName: 'Nivel Intermedio PJ',
  origin: 'LEVEL_CONFIRMATION',
};

const history: TrainingHistoryDto = {
  leader: { personId: 42, fullName: 'Ana Rojas', ci: '6543210' },
  asOf: '2026-12-05',
  levels: [manualLevel, confirmedLevel],
  modules: [presentableModule, expiredManualModule, notApprovedModule],
  taughtModules: [],
};

const emptyHistory: TrainingHistoryDto = { ...history, levels: [], modules: [] };

describe('TrainingHistoryPage', () => {
  let fixture: ComponentFixture<TrainingHistoryPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TrainingHistoryPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(TrainingHistoryPage);
    http = TestBed.inject(HttpTestingController);
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => http.verify());

  it('muestra dos programaciones de Rover y distingue ausencia de asistencia sin registrar', async () => {
    await load({
      ...emptyHistory,
      roverProgrammings: [
        { programmingId: 1, moduleName: 'Liderazgo', sessions: [{ partNumber: 1, date: '2026-03-10', present: true }] },
        { programmingId: 2, moduleName: 'Liderazgo', sessions: [
          { partNumber: 1, date: '2026-05-10', present: false },
          { partNumber: 2, date: '2026-05-11', present: null },
        ] },
      ],
    });
    expect(byTestId('training-history-empty')).toBeNull();
    expect(root.querySelectorAll('[data-testid="rover-programming"]')).toHaveLength(2);
    const sessions = [...root.querySelectorAll('[data-testid="rover-session"]')];
    expect(sessions.map((session) => session.getAttribute('data-present'))).toEqual(['true', 'false', null]);
  });

  function start(): void {
    fixture.detectChanges();
    TestBed.tick();
  }

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function load(response: TrainingHistoryDto, url = MY_HISTORY_URL): Promise<void> {
    start();
    http.expectOne(url).flush(response);
    await settle();
  }

  async function fail(status: number, type?: string, url = MY_HISTORY_URL): Promise<void> {
    start();
    http
      .expectOne(url)
      .flush(type ? { type, status } : null, { status, statusText: 'Error' });
    await settle();
  }

  function byTestId(testId: string): HTMLElement | null {
    return root.querySelector(`[data-testid="${testId}"]`);
  }

  function rowsOf(table: string): HTMLElement[] {
    return Array.from(byTestId(table)?.querySelectorAll('[data-testid="data-table-row"]') ?? []);
  }

  function statusesIn(element: HTMLElement | null | undefined, column: string): string[] {
    return Array.from(
      element?.querySelectorAll(`[data-column="${column}"] [data-status]`) ?? [],
    ).map((badge) => badge.getAttribute('data-status')!);
  }

  it('sin dirigente indicado carga el historial propio', async () => {
    await load(history);

    expect(rowsOf('modules-table')).toHaveLength(3);
    expect(rowsOf('levels-table')).toHaveLength(2);
  });

  it('con un dirigente indicado carga su historial', async () => {
    fixture.componentRef.setInput('personId', 42);
    await load(history, '/api/v1/leaders/42/training-history');

    expect(byTestId('history-leader')?.textContent).toContain('Ana Rojas');
  });

  it('muestra los módulos con su nombre en el orden de la API', async () => {
    await load(history);

    const names = rowsOf('modules-table').map((row) =>
      row.querySelector('[data-column="module"]')?.textContent,
    );
    expect(names[0]).toContain('Introducción al Programa');
    expect(names[2]).toContain('Métodos');
  });

  it('marca Aprobado y Presentable un módulo aprobado reciente', async () => {
    await load(history);

    const row = rowsOf('modules-table')[0];
    expect(statusesIn(row, 'status')).toEqual(['APPROVED']);
    expect(statusesIn(row, 'presentable')).toEqual(['PRESENTABLE']);
    expect(row?.querySelector('[data-column="approvalDate"]')?.textContent).toContain('sáb 15/03/25');
  });

  it('marca aprobado pero No presentable un módulo de hace más de 2 años', async () => {
    await load(history);

    const row = rowsOf('modules-table')[1];
    expect(statusesIn(row, 'status')).toEqual(['APPROVED']);
    expect(statusesIn(row, 'presentable')).toEqual(['NOT_PRESENTABLE']);
  });

  it('marca No aprobado sin fecha ni estado de presentable', async () => {
    await load(history);

    const row = rowsOf('modules-table')[2];
    expect(statusesIn(row, 'status')).toEqual(['NOT_APPROVED']);
    expect(statusesIn(row, 'presentable')).toEqual([]);
  });

  it('muestra obligatorio o voluntario por módulo', async () => {
    await load(history);

    const [first, second] = rowsOf('modules-table');
    expect(statusesIn(first, 'kind')).toEqual(['MANDATORY']);
    expect(statusesIn(second, 'kind')).toEqual(['VOLUNTARY']);
  });

  it('indica el nivel en que se usó el módulo', async () => {
    await load(history);

    const row = rowsOf('modules-table')[1];
    expect(row?.querySelector('[data-column="usedInLevels"]')?.textContent).toContain('GI_BASIC');
  });

  it('a un módulo obligatorio le muestra todos los niveles en que se usó, aunque siga presentable', async () => {
    await load({
      ...history,
      modules: [
        {
          ...presentableModule,
          usedInLevels: [
            { levelCode: 'IM III', confirmedOn: '2026-12-10' },
            { levelCode: 'IM I-II', confirmedOn: '2026-03-06' },
          ],
        },
      ],
    });

    const row = rowsOf('modules-table')[0]!;
    const uses = Array.from(row.querySelectorAll('[data-testid="module-used"]'));
    expect(uses.map((use) => use.textContent)).toEqual([
      expect.stringMatching(/IM III.*10\/12\/26/),
      expect.stringMatching(/IM I-II.*06\/03\/26/),
    ]);
    expect(statusesIn(row, 'presentable')).toEqual(['PRESENTABLE']);
  });

  it('indica el nivel que reserva el módulo sin darlo por usado', async () => {
    await load({
      ...history,
      modules: [
        { ...presentableModule, presentableToday: false, reservedForLevelCode: 'IM I-II' },
        expiredManualModule,
      ],
    });

    const [reservedRow, usedRow] = rowsOf('modules-table');
    expect(reservedRow?.querySelector('[data-testid="module-reserved"]')?.textContent).toContain(
      'IM I-II',
    );
    expect(reservedRow?.querySelector('[data-testid="module-used"]')).toBeNull();
    expect(usedRow?.querySelector('[data-testid="module-used"]')).not.toBeNull();
    expect(usedRow?.querySelector('[data-testid="module-reserved"]')).toBeNull();
  });

  it('lista todas las aprobaciones de un módulo pero lo cuenta una sola vez', async () => {
    await load({
      ...history,
      modules: [presentableModule, { ...presentableModule, approvalDate: '2025-01-10' }],
    });

    expect(rowsOf('modules-table')).toHaveLength(2);
    expect(byTestId('approved-count')?.textContent?.trim()).toBe('1');
    expect(byTestId('presentable-count')?.textContent?.trim()).toBe('1');
  });

  it('muestra el origen del módulo y quién lo registró a mano', async () => {
    await load(history);

    const [systemRow, manualRow] = rowsOf('modules-table');
    expect(statusesIn(systemRow, 'origin')).toEqual(['SYSTEM']);
    expect(statusesIn(manualRow, 'origin')).toEqual(['MANUAL_REGISTRATION']);
    expect(manualRow?.querySelector('[data-column="origin"]')?.textContent).toContain('Luis Paz');
  });

  it('muestra el origen y la fecha de cada nivel', async () => {
    await load(history);

    const [manualRow, confirmedRow] = rowsOf('levels-table');
    expect(statusesIn(manualRow, 'origin')).toEqual(['MANUAL_REGISTRATION']);
    expect(statusesIn(confirmedRow, 'origin')).toEqual(['LEVEL_CONFIRMATION']);
    expect(manualRow?.querySelector('[data-column="grantedOn"]')?.textContent).toContain(
      'dom 10/08/25',
    );
  });

  it('muestra quién otorgó cada nivel y cuándo se registró, en hora de Bolivia', async () => {
    await load(history);

    for (const row of rowsOf('levels-table')) {
      const origin = row.querySelector('[data-column="origin"]')!.textContent;
      expect(origin).toContain('Luis Paz');
      expect(origin).toContain('sáb 05/12/26, 21:30');
    }
  });

  it('muestra un único estado vacío sin módulos ni niveles', async () => {
    await load(emptyHistory);

    expect(byTestId('training-history-empty')).not.toBeNull();
    expect(byTestId('modules-table')).toBeNull();
    expect(byTestId('levels-table')).toBeNull();
  });

  it('con módulos y sin niveles muestra el vacío solo en los niveles', async () => {
    await load({ ...history, levels: [] });

    expect(byTestId('training-history-empty')).toBeNull();
    expect(byTestId('levels-table')?.querySelector('[data-testid="empty-state"]')).not.toBeNull();
    expect(rowsOf('modules-table')).toHaveLength(3);
  });

  it('muestra la carga mientras espera la respuesta', async () => {
    start();

    expect(byTestId('training-history-loading')).not.toBeNull();
    http.expectOne(MY_HISTORY_URL).flush(history);
    await settle();
    expect(byTestId('training-history-loading')).toBeNull();
  });

  it('ante un error muestra la tarjeta de error y reintenta', async () => {
    await fail(500);

    const card = byTestId('state-card');
    expect(card?.getAttribute('data-variant')).toBe('danger');

    byTestId('training-history-retry')?.querySelector('button')?.click();
    TestBed.tick();
    http.expectOne(MY_HISTORY_URL).flush(history);
    await settle();
    expect(byTestId('state-card')).toBeNull();
    expect(rowsOf('modules-table')).toHaveLength(3);
  });

  it('sin dirigente asociado a la sesión informa sin ofrecer reintento', async () => {
    await fail(404, 'urn:dsc:training-history:leader-not-found');

    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    expect(byTestId('training-history-retry')).toBeNull();
  });

  it('un historial ajeno sin permiso se rechaza sin ofrecer reintento', async () => {
    fixture.componentRef.setInput('personId', 99);
    await fail(403, 'urn:dsc:authorization:forbidden', '/api/v1/leaders/99/training-history');

    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('danger');
    expect(byTestId('training-history-retry')).toBeNull();
  });

  it('sin módulos como disertante no muestra la sección', async () => {
    await load(history);

    expect(byTestId('taught-section')).toBeNull();
  });

  it('cuenta los módulos disertados y por disertar', async () => {
    await load({
      ...history,
      levels: [],
      modules: [],
      taughtModules: [
        {
          moduleId: 1,
          moduleName: 'Primeros auxilios',
          deliveredSessions: 2,
          lastDeliveredOn: '2026-11-28',
          pendingSessions: 1,
          nextSessionOn: '2026-12-05',
        },
        {
          moduleId: 2,
          moduleName: 'Método Scout',
          deliveredSessions: 4,
          lastDeliveredOn: '2026-11-08',
          pendingSessions: 0,
          nextSessionOn: null,
        },
      ],
    });

    expect(rowsOf('taught-table')).toHaveLength(2);
    expect(byTestId('delivered-count')?.textContent?.trim()).toBe('2');
    expect(byTestId('pending-count')?.textContent?.trim()).toBe('1');
  });

  it('a un módulo no aprobado le indica reinscribirse y enlaza al calendario', async () => {
    await load(history);

    const [approvedRow, , notApprovedRow] = rowsOf('modules-table');
    const help = notApprovedRow?.querySelector('[data-testid="retake-module-help"]');
    expect(help?.querySelector('a')?.getAttribute('href')).toBe('/calendario');
    expect(approvedRow?.querySelector('[data-testid="retake-module-help"]')).toBeNull();
  });

  it('un dirigente no numérico se trata como no encontrado sin llamar al backend', async () => {
    fixture.componentRef.setInput('personId', 'abc');
    start();
    await settle();

    http.expectNone(() => true);
    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    expect(byTestId('training-history-retry')).toBeNull();
  });

  it('avisa del dirigente cargado', async () => {
    const loaded: unknown[] = [];
    fixture.componentInstance.leaderLoaded.subscribe((leader) => loaded.push(leader));
    fixture.componentRef.setInput('personId', 42);
    await load(history, '/api/v1/leaders/42/training-history');

    expect(loaded).toEqual([history.leader]);
  });
});
