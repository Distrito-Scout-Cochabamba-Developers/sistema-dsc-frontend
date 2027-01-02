import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { AUTH_TOKEN_STORAGE_KEY } from '@core/utils/auth-token.storage';

import { LeaderTrainingLevelsPage } from './leader-training-levels-page';
import type { LeaderTrainingLevelDto, TrainingHistoryDto } from './training-history.models';

const LEVELS_URL = '/api/v1/leaders/42/training-levels';
const HISTORY_URL = '/api/v1/leaders/42/training-history';
const WITHDRAWAL_URL = `${LEVELS_URL}/11/withdrawal`;

const CURRENT: LeaderTrainingLevelDto = {
  id: 11,
  levelCode: 'IM_III',
  levelName: 'IM III',
  lineCode: 'PJ',
  grantedOn: '2025-08-10',
  grantedAt: '2026-12-06T01:30:00Z',
  origin: 'MANUAL_REGISTRATION',
  grantedBy: { personId: 7, fullName: 'Luis Paz' },
  certificateFileId: null,
  current: true,
  withdrawal: null,
};

const WITHDRAWN: LeaderTrainingLevelDto = {
  ...CURRENT,
  id: 10,
  origin: 'LEVEL_CONFIRMATION',
  current: false,
  withdrawal: {
    reason: 'Registrado por error',
    withdrawnAt: '2026-12-08T14:20:00Z',
    withdrawnBy: { personId: 8, fullName: 'Rita Soria' },
  },
};

const HISTORY: TrainingHistoryDto = {
  leader: { personId: 42, fullName: 'Ana Rojas', ci: '6543210' },
  asOf: '2026-12-10',
  levels: [],
  modules: [],
  taughtModules: [],
};

/** jsdom no implementa `showModal()` ni `close()`. */
function polyfillDialog(): void {
  const proto = HTMLDialogElement.prototype;
  proto.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  proto.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

describe('LeaderTrainingLevelsPage', () => {
  let fixture: ComponentFixture<LeaderTrainingLevelsPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeAll(polyfillDialog);

  beforeEach(() => {
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(AUTH_TOKEN_STORAGE_KEY);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function render(role: string, personId = '42'): Promise<void> {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 7,
      username: 'luis.paz',
      email: 'luis.paz@example.test',
      roles: [role],
      displayName: 'luis.paz',
    });
    fixture = TestBed.createComponent(LeaderTrainingLevelsPage);
    fixture.componentRef.setInput('personId', personId);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    TestBed.tick();
  }

  async function open(role: string, levels: readonly LeaderTrainingLevelDto[]): Promise<void> {
    await render(role);
    http.expectOne(HISTORY_URL).flush(HISTORY);
    http.expectOne(LEVELS_URL).flush(levels);
    await settle();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  function rows(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="data-table-row"]'));
  }

  function statuses(row: HTMLElement): (string | null)[] {
    return Array.from(row.querySelectorAll('[data-status]')).map((badge) =>
      badge.getAttribute('data-status'),
    );
  }

  describe('consulta', () => {
    it('muestra de quién son los niveles', async () => {
      await open('DISTRICT_SECRETARY', [CURRENT]);

      expect(byTestId('levels-leader')?.textContent).toContain('Ana Rojas');
    });

    it('muestra estado, origen, fecha de obtención y quién registró el nivel y cuándo', async () => {
      await open('DISTRICT_SECRETARY', [CURRENT]);

      const [row] = rows();
      expect(statuses(row!)).toEqual(['LEVEL_CURRENT', 'MANUAL_REGISTRATION']);
      expect(row!.querySelector('[data-column="grantedOn"]')!.textContent).toContain(
        'dom 10/08/25',
      );
      const registration = row!.querySelector('[data-column="registration"]')!.textContent;
      expect(registration).toContain('Luis Paz');
      expect(registration).toContain('sáb 05/12/26, 21:30');
      expect(byTestId('level-withdrawal')).toBeNull();
    });

    it('conserva el nivel retirado con motivo, quién y cuándo junto al vigente', async () => {
      await open('DISTRICT_SECRETARY', [CURRENT, WITHDRAWN]);

      expect(rows().map(statuses)).toEqual([
        ['LEVEL_CURRENT', 'MANUAL_REGISTRATION'],
        ['LEVEL_WITHDRAWN', 'LEVEL_CONFIRMATION'],
      ]);
      const withdrawal = byTestId('level-withdrawal', rows()[1])!.textContent;
      expect(withdrawal).toContain('Registrado por error');
      expect(withdrawal).toContain('Rita Soria');
      expect(withdrawal).toContain('mar 08/12/26, 10:20');
    });

    it('sin niveles muestra el estado vacío', async () => {
      await open('DISTRICT_SECRETARY', []);

      expect(rows()).toHaveLength(0);
      expect(byTestId('empty-state')).not.toBeNull();
    });

    it('si la carga falla por el servidor permite reintentar', async () => {
      await render('DISTRICT_SECRETARY');
      http.expectOne(HISTORY_URL).flush(HISTORY);
      http.expectOne(LEVELS_URL).flush(null, { status: 503, statusText: 'Error' });
      await settle();

      byTestId('levels-retry')!.querySelector('button')!.click();
      TestBed.tick();
      http.expectOne(LEVELS_URL).flush([CURRENT]);
      await settle();

      expect(rows()).toHaveLength(1);
    });

    it('si el dirigente no existe lo informa sin ofrecer reintento', async () => {
      const problem = { type: 'urn:dsc:training-history:leader-not-found' };
      await render('DISTRICT_SECRETARY');
      http.expectOne(HISTORY_URL).flush(problem, { status: 404, statusText: 'Not Found' });
      http.expectOne(LEVELS_URL).flush(problem, { status: 404, statusText: 'Not Found' });
      await settle();

      expect(byTestId('state-card')).not.toBeNull();
      expect(byTestId('levels-retry')).toBeNull();
    });

    it('con un identificador no numérico informa sin consultar la API', async () => {
      await render('DISTRICT_SECRETARY', 'abc');
      await settle();

      expect(byTestId('state-card')).not.toBeNull();
    });

    it('si solo falla el nombre del dirigente, los niveles se muestran igual', async () => {
      await render('DISTRICT_SECRETARY');
      http.expectOne(HISTORY_URL).flush(null, { status: 503, statusText: 'Error' });
      http.expectOne(LEVELS_URL).flush([CURRENT]);
      await settle();

      expect(rows()).toHaveLength(1);
      expect(byTestId('levels-leader')).toBeNull();
    });
  });

  describe('retiro', () => {
    function dialog(): HTMLDialogElement | null {
      return root.querySelector('dialog[open]');
    }

    function confirmButton(): HTMLButtonElement {
      return byTestId('reason-dialog-confirm')!.querySelector('button')!;
    }

    function toastKinds(): string[] {
      return TestBed.inject(NotificationToastService)
        .toasts()
        .map(({ kind }) => kind);
    }

    async function write(reason: string): Promise<void> {
      const field = dialog()!.querySelector('textarea')!;
      field.value = reason;
      field.dispatchEvent(new Event('input'));
      await settle();
    }

    async function openDialog(): Promise<void> {
      await open('ADULT_RESOURCES_COORDINATOR', [CURRENT]);
      byTestId('withdraw-level')!.querySelector('button')!.click();
      await settle();
    }

    async function submit(reason: string): Promise<void> {
      await openDialog();
      await write(reason);
      confirmButton().click();
      fixture.detectChanges();
    }

    async function reloadWith(levels: readonly LeaderTrainingLevelDto[]): Promise<void> {
      fixture.detectChanges();
      TestBed.tick();
      http.expectOne(LEVELS_URL).flush(levels);
      await settle();
    }

    it.each(['DISTRICT_TRAINING_MANAGER', 'ADULT_RESOURCES_COORDINATOR'])(
      '%s puede retirar solo los niveles vigentes',
      async (role) => {
        await open(role, [CURRENT, WITHDRAWN]);

        expect(rows().map((row) => byTestId('withdraw-level', row) !== null)).toEqual([
          true,
          false,
        ]);
      },
    );

    it('la Secretaría Distrital consulta sin poder retirar ni registrar', async () => {
      await open('DISTRICT_SECRETARY', [CURRENT]);

      expect(byTestId('withdraw-level')).toBeNull();
      expect(byTestId('register-level')).toBeNull();
    });

    it('exige un motivo de hasta 255 caracteres', async () => {
      await openDialog();
      expect(confirmButton().disabled).toBe(true);

      await write('   ');
      expect(confirmButton().disabled).toBe(true);

      await write('a'.repeat(256));
      expect(confirmButton().disabled).toBe(true);

      await write('a'.repeat(255));
      expect(confirmButton().disabled).toBe(false);
    });

    it('envía el motivo, cierra el diálogo y muestra el nivel retirado', async () => {
      await submit('  Registrado por error ');

      const request = http.expectOne({ method: 'POST', url: WITHDRAWAL_URL });
      expect(request.request.body).toEqual({ reason: 'Registrado por error' });
      const withdrawn = { ...WITHDRAWN, id: 11 };
      request.flush(withdrawn);
      await reloadWith([withdrawn]);

      expect(dialog()).toBeNull();
      expect(toastKinds()).toEqual(['success']);
      expect(statuses(rows()[0]!)).toContain('LEVEL_WITHDRAWN');
    });

    it('si ya estaba retirado, avisa y recarga para mostrar el primer retiro', async () => {
      await submit('Otro motivo');

      http
        .expectOne(WITHDRAWAL_URL)
        .flush(
          { type: 'urn:dsc:training-level:already-withdrawn' },
          { status: 409, statusText: 'Conflict' },
        );
      await reloadWith([{ ...WITHDRAWN, id: 11 }]);

      expect(dialog()).toBeNull();
      expect(toastKinds()).toEqual(['error']);
      expect(byTestId('level-withdrawal')!.textContent).toContain('Registrado por error');
      expect(byTestId('withdraw-level')).toBeNull();
    });

    it('si falla el servidor, conserva el diálogo y el motivo para reintentar', async () => {
      await submit('Registrado por error');

      http.expectOne(WITHDRAWAL_URL).flush(null, { status: 503, statusText: 'Error' });
      await settle();

      expect(byTestId('withdraw-error', dialog()!)).not.toBeNull();
      expect(dialog()!.querySelector('textarea')!.value).toBe('Registrado por error');
      expect(confirmButton().disabled).toBe(false);
    });

    it('al salir de la pantalla el retiro continúa y avisa del éxito', async () => {
      await submit('Registrado por error');
      fixture.destroy();

      const request = http.expectOne(WITHDRAWAL_URL);
      expect(request.cancelled).toBe(false);
      request.flush({ ...WITHDRAWN, id: 11 });
      TestBed.tick();

      expect(toastKinds()).toEqual(['success']);
    });

    it('al salir de la pantalla también avisa si el retiro falla', async () => {
      await submit('Registrado por error');
      fixture.destroy();

      http.expectOne(WITHDRAWAL_URL).flush(null, { status: 503, statusText: 'Error' });
      TestBed.tick();

      expect(toastKinds()).toEqual(['error']);
    });

    it('cancelar no retira el nivel', async () => {
      await openDialog();
      byTestId('reason-dialog-cancel')!.querySelector('button')!.click();
      await settle();

      expect(dialog()).toBeNull();
      expect(byTestId('withdraw-level')).not.toBeNull();
    });
  });

  describe('certificado', () => {
    const CERTIFIED: LeaderTrainingLevelDto = { ...CURRENT, certificateFileId: 901 };
    const CERTIFIED_WITHDRAWN: LeaderTrainingLevelDto = {
      ...WITHDRAWN,
      certificateFileId: 900,
      grantedAt: '2026-12-01T15:00:00Z',
    };

    let saved: string[];

    beforeEach(() => {
      saved = [];
      URL.createObjectURL ??= () => '';
      URL.revokeObjectURL ??= () => undefined;
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        saved.push(this.download);
      });
    });

    afterEach(() => vi.restoreAllMocks());

    function certificateButton(row: HTMLElement): HTMLButtonElement | null {
      return byTestId('level-certificate', row)?.querySelector('button') ?? null;
    }

    it('guarda el certificado con el nombre que indica la API', async () => {
      await open('DISTRICT_SECRETARY', [CERTIFIED]);

      certificateButton(rows()[0]!)!.click();
      http.expectOne({ method: 'GET', url: '/api/v1/files/901' }).flush(new Blob(['%PDF']), {
        headers: { 'Content-Disposition': 'attachment; filename=diploma.pdf' },
      });
      await settle();

      expect(saved).toEqual(['diploma.pdf']);
    });

    it('sin nombre en la respuesta usa el del nivel con la extensión de su contenido', async () => {
      await open('DISTRICT_SECRETARY', [CERTIFIED]);

      certificateButton(rows()[0]!)!.click();
      http.expectOne('/api/v1/files/901').flush(new Blob(['\x89PNG'], { type: 'image/png' }));
      await settle();

      expect(saved).toHaveLength(1);
      expect(saved[0]).toMatch(/IM III\.png$/);
    });

    it('lo ofrecen los niveles vigentes o retirados que tienen certificado, y solo ellos', async () => {
      await open('DISTRICT_SECRETARY', [CERTIFIED, CERTIFIED_WITHDRAWN, { ...WITHDRAWN, id: 9 }]);

      expect(rows().map((row) => certificateButton(row) !== null)).toEqual([true, true, false]);
      expect(byTestId('withdraw-level')).toBeNull();
    });

    it('el nombre accesible distingue dos registros del mismo nivel', async () => {
      await open('DISTRICT_SECRETARY', [CERTIFIED, CERTIFIED_WITHDRAWN]);

      const names = rows().map((row) => certificateButton(row)!.getAttribute('aria-label'));
      expect(names[0]).toContain('IM III');
      expect(names[1]).toContain('IM III');
      expect(names[0]).not.toBe(names[1]);
    });

    it('mientras descarga lo indica y no admite otra descarga', async () => {
      await open('DISTRICT_SECRETARY', [CERTIFIED, CERTIFIED_WITHDRAWN]);
      const [first, second] = rows().map((row) => certificateButton(row)!);

      first!.click();
      first!.click();
      second!.click();
      fixture.detectChanges();

      const request = http.expectOne('/api/v1/files/901');
      expect(first!.getAttribute('aria-busy')).toBe('true');
      expect(second!.getAttribute('aria-busy')).toBeNull();
      expect([first!.disabled, second!.disabled]).toEqual([true, true]);

      request.flush(new Blob(['%PDF']));
      await settle();
      expect([first!.disabled, second!.disabled]).toEqual([false, false]);
      expect(saved).toHaveLength(1);
    });

    it('si falla avisa y permite reintentar', async () => {
      await open('DISTRICT_SECRETARY', [CERTIFIED]);

      certificateButton(rows()[0]!)!.click();
      http
        .expectOne('/api/v1/files/901')
        .flush(new Blob(['{}']), { status: 404, statusText: 'Not Found' });
      await settle();

      expect(
        TestBed.inject(NotificationToastService)
          .toasts()
          .map(({ kind }) => kind),
      ).toEqual(['error']);
      expect(saved).toEqual([]);
      expect(certificateButton(rows()[0]!)!.disabled).toBe(false);
    });

    it('al salir de la pantalla cancela la descarga', async () => {
      await open('DISTRICT_SECRETARY', [CERTIFIED]);
      certificateButton(rows()[0]!)!.click();

      fixture.destroy();

      expect(http.expectOne('/api/v1/files/901').cancelled).toBe(true);
    });
  });

  describe('enlaces', () => {
    it('vuelve al historial del dirigente', async () => {
      await open('DISTRICT_SECRETARY', [CURRENT]);

      expect(byTestId('back-to-leader-history')?.getAttribute('href')).toBe(
        '/formacion/dirigentes/42/historial',
      );
    });

    it('un rol autorizado va a registrar un nivel con el dirigente elegido', async () => {
      await open('DISTRICT_TRAINING_MANAGER', []);

      expect(byTestId('register-level')?.getAttribute('href')).toBe(
        '/formacion/dirigentes/registrar-nivel?personId=42',
      );
    });
  });
});
