import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AuthSessionService } from '@core/services/auth-session.service';
import { AUTH_TOKEN_STORAGE_KEY } from '@core/utils/auth-token.storage';
import { typeDate } from '@shared/components/form-controls/date-picker/date-picker.testing';

import type {
  LeaderSearchResultDto,
  LeaderTrainingLevelDto,
  TrainingHistoryDto,
  TrainingLevelCatalogItemDto,
  TrainingModuleEntryDto,
} from './training-history.models';
import { LEADER_TRAINING_HISTORY_ROUTES, TRAINING_HISTORY_ROUTES } from './training-history.routes';

const SEARCH_URL = '/api/v1/training-history/leaders';
const MARTA_HISTORY_URL = '/api/v1/leaders/933003/training-history';
const MY_HISTORY_URL = '/api/v1/me/training-history';

const RITA = { personId: 933011, fullName: 'Rita Paz Soria' };

const SEARCH_RESULTS: readonly LeaderSearchResultDto[] = [
  { personId: 933003, fullName: 'Marta Choque Lima', ci: '9330033', groupName: null },
];

const introduction: TrainingModuleEntryDto = {
  moduleId: 933101,
  moduleName: 'Introducción al Programa de Jóvenes',
  lineCodes: ['PJ'],
  kind: 'MANDATORY',
  mandatoryForLevelCodes: ['PJ_BASIC'],
  approved: true,
  approvalDate: '2026-11-28',
  presentableToday: true,
  usedInLevels: [],
  reservedForLevelCode: null,
  origin: 'SYSTEM',
  registeredBy: null,
  certificateFileId: null,
};

const MARTA_HISTORY: TrainingHistoryDto = {
  leader: { personId: 933003, fullName: 'Marta Choque Lima', ci: '9330033' },
  asOf: '2026-12-05',
  levels: [],
  modules: [
    {
      ...introduction,
      moduleId: 933102,
      moduleName: 'Métodos educativos',
      approvalDate: '2024-06-15',
      presentableToday: false,
    },
    {
      ...introduction,
      moduleId: 933104,
      moduleName: 'Ética del dirigente',
      lineCodes: ['GI'],
      kind: 'VOLUNTARY',
      mandatoryForLevelCodes: [],
      approvalDate: '2025-03-10',
      origin: 'MANUAL_REGISTRATION',
      registeredBy: RITA,
      certificateFileId: 1,
    },
  ],
  taughtModules: [],
};

const ANA_HISTORY: TrainingHistoryDto = {
  leader: { personId: 933001, fullName: 'Ana Quispe Rojas', ci: '9330011' },
  asOf: '2026-12-05',
  levels: [
    {
      levelCode: 'PJ_BASIC',
      levelName: 'Nivel Básico PJ',
      lineCode: 'PJ',
      grantedOn: '2025-08-10',
      grantedAt: '2026-12-05T14:20:00Z',
      origin: 'MANUAL_REGISTRATION',
      grantedBy: RITA,
    },
  ],
  modules: [introduction],
  taughtModules: [],
};

describe('Historial formativo (integración de rutas)', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    vi.useFakeTimers();
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(AUTH_TOKEN_STORAGE_KEY);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: 'formacion/historial', children: TRAINING_HISTORY_ROUTES },
            { path: 'formacion/dirigentes', children: LEADER_TRAINING_HISTORY_ROUTES },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  function signIn(roles: string[]): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 933510,
      personId: 933010,
      username: 'sara.vidal',
      email: 'sara.vidal@example.test',
      roles,
      displayName: 'sara.vidal',
    });
  }

  async function settle(): Promise<void> {
    await vi.runAllTimersAsync();
    harness.detectChanges();
    TestBed.tick();
  }

  function root(): HTMLElement {
    return harness.routeNativeElement!;
  }

  function byTestId(testId: string): HTMLElement | null {
    return root().querySelector(`[data-testid="${testId}"]`);
  }

  function moduleRows(): HTMLElement[] {
    return Array.from(
      byTestId('modules-table')?.querySelectorAll<HTMLElement>('[data-testid="data-table-row"]') ??
        [],
    );
  }

  function statusesIn(row: HTMLElement | undefined, column: string): string[] {
    return Array.from(row?.querySelectorAll(`[data-column="${column}"] [data-status]`) ?? []).map(
      (badge) => badge.getAttribute('data-status')!,
    );
  }

  it('busca a un dirigente por CI y abre su historial con módulos vencidos y registrados a mano', async () => {
    signIn(['DISTRICT_SECRETARY']);
    await harness.navigateByUrl('/formacion/dirigentes');
    await settle();

    const input = root().querySelector<HTMLInputElement>('[role="combobox"]')!;
    input.value = '9330033';
    input.dispatchEvent(new Event('input'));
    await settle();
    const search = http.expectOne((req) => req.url === SEARCH_URL);
    expect(search.request.params.get('search')).toBe('9330033');
    search.flush(SEARCH_RESULTS);
    await settle();
    vi.useRealTimers();

    root()
      .querySelector<HTMLElement>('[role="option"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    // La página se importa de forma diferida: con la máquina cargada supera el segundo por defecto.
    const history = await vi.waitFor(() => http.expectOne(MARTA_HISTORY_URL), { timeout: 4000 });
    history.flush(MARTA_HISTORY);
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(byTestId('history-leader')).not.toBeNull();
    });

    expect(byTestId('history-leader')?.textContent).toContain('9330033');
    expect(byTestId('register-prior-module')).toBeNull();
    const [expired, manual] = moduleRows();
    expect(statusesIn(expired, 'status')).toEqual(['APPROVED']);
    expect(statusesIn(expired, 'presentable')).toEqual(['NOT_PRESENTABLE']);
    expect(expired?.querySelector('[data-column="approvalDate"]')?.textContent).toContain(
      'sáb 15/06/24',
    );
    expect(statusesIn(manual, 'origin')).toEqual(['MANUAL_REGISTRATION']);
    expect(statusesIn(manual, 'presentable')).toEqual(['PRESENTABLE']);
    expect(manual?.textContent).toContain(RITA.fullName);
    expect(byTestId('approved-count')?.textContent?.trim()).toBe('2');
    expect(byTestId('presentable-count')?.textContent?.trim()).toBe('1');
  });

  it('la ruta de niveles muestra los del dirigente de la URL', async () => {
    signIn(['DISTRICT_SECRETARY']);
    await harness.navigateByUrl('/formacion/dirigentes/933003/niveles');
    await settle();
    http.expectOne(MARTA_HISTORY_URL).flush(MARTA_HISTORY);
    http.expectOne('/api/v1/leaders/933003/training-levels').flush([]);
    await settle();

    expect(byTestId('levels-leader')?.textContent).toContain('9330033');
  });

  it('de la lista de niveles se registra uno al mismo dirigente y se vuelve a la lista con el nivel nuevo', async () => {
    const levelsUrl = '/api/v1/leaders/933003/training-levels';
    const catalog: readonly TrainingLevelCatalogItemDto[] = [
      {
        code: 'IM III',
        name: 'IM III',
        trainingLineCode: 'PJ',
        lineName: 'Programa de Jóvenes',
        isActive: true,
      },
    ];
    const granted: LeaderTrainingLevelDto = {
      id: 11,
      levelCode: 'IM III',
      levelName: 'IM III',
      lineCode: 'PJ',
      grantedOn: '2025-08-10',
      grantedAt: '2026-12-05T14:20:00Z',
      origin: 'MANUAL_REGISTRATION',
      grantedBy: RITA,
      certificateFileId: null,
      current: true,
      withdrawal: null,
    };
    // Las páginas se importan de forma diferida: con la máquina cargada superan el segundo por defecto.
    const nextRequest = (url: string) =>
      vi.waitFor(
        () => {
          harness.detectChanges();
          return http.expectOne(url);
        },
        { timeout: 4000 },
      );
    const choose = (id: string, value: string): void => {
      const select = root().querySelector<HTMLSelectElement>(`select#${id}`)!;
      select.value = value;
      select.dispatchEvent(new Event('change'));
      harness.detectChanges();
    };

    vi.useRealTimers();
    signIn(['DISTRICT_TRAINING_MANAGER']);
    await harness.navigateByUrl('/formacion/dirigentes/933003/niveles');
    (await nextRequest(MARTA_HISTORY_URL)).flush(MARTA_HISTORY);
    (await nextRequest(levelsUrl)).flush([]);

    byTestId('register-level')!.click();
    (await nextRequest('/api/v1/training-levels')).flush(catalog);
    (await nextRequest(MARTA_HISTORY_URL)).flush(MARTA_HISTORY);
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(byTestId('grant-level-leader')?.textContent).toContain('9330033');
      expect(root().querySelectorAll('select#grant-level-line option[value="PJ"]')).toHaveLength(1);
    });
    choose('grant-level-line', 'PJ');
    choose('grant-level-level', 'IM III');
    typeDate(root(), 'grant-level-date', '2025-08-10');
    harness.detectChanges();
    root().querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));

    const registration = await nextRequest(levelsUrl);
    expect(registration.request.method).toBe('POST');
    registration.flush(granted, { status: 201, statusText: 'Created' });

    (await nextRequest(MARTA_HISTORY_URL)).flush(MARTA_HISTORY);
    (await nextRequest(levelsUrl)).flush([granted]);
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(byTestId('leader-levels-table')?.textContent).toContain('IM III');
    });
    expect(TestBed.inject(Router).url).toBe('/formacion/dirigentes/933003/niveles');
  }, 20_000);

  it('Mi historial muestra el módulo aprobado con la fecha de la última sesión y el nivel manual', async () => {
    signIn([]);
    await harness.navigateByUrl('/formacion/historial');
    await settle();
    http.expectOne(MY_HISTORY_URL).flush(ANA_HISTORY);
    await settle();

    const [approved] = moduleRows();
    expect(statusesIn(approved, 'status')).toEqual(['APPROVED']);
    expect(statusesIn(approved, 'kind')).toEqual(['MANDATORY']);
    expect(approved?.querySelector('[data-column="approvalDate"]')?.textContent).toContain(
      'sáb 28/11/26',
    );
    expect(byTestId('levels-count')?.textContent?.trim()).toBe('1');
    expect(byTestId('history-leader')).toBeNull();
  });
});
