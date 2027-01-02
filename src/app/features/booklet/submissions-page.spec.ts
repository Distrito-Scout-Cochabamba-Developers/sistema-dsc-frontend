import { HttpEventType, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  type TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import type { AuthRoleCode } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { MAX_FILE_SIZE_MB } from '@core/tokens/max-file-size.token';

import {
  ACCEPTED_ADVISORY,
  CLOSED_NOT_APPROVED_BOOKLET_DETAIL,
  FIRST_SUBMISSION,
  INSUFFICIENT_CHECK,
  NEW_BOOKLET,
  PRESENTABLE_CHECK,
  READY_BOOKLET,
  REJECTED_ADVISORY,
  SECOND_SUBMISSION,
  SUBMITTED_BOOKLET,
  TERMINATED_ADVISORY,
  THIRD_ENABLED_BOOKLET,
  THIRD_SUBMISSION,
} from './booklet.fixtures';
import type { BookletDto, ModuleCheckDto, SubmissionDto } from './booklet.models';
import { BOOKLET_ROUTES } from './booklet.routes';

const PAGE = '/formacion/cuadernillo/5/envios';
const BOOKLET_URL = '/api/v1/booklets/5';
const SUBMISSIONS_URL = '/api/v1/booklets/5/submissions';
const MODULES_URL = '/api/v1/booklets/5/presentable-modules';
const BRANCH_URL = '/api/v1/booklets/5/incorrect-branch';
const ADVISOR_ID = 7;
const LEADER_ID = 42;
const REVIEWER_ID = 11;
const SUPERVISOR_ID = 70;

const PDF = new File(['%PDF'], 'cuadernillo.pdf', { type: 'application/pdf' });
const EXCEL = new File(['PK'], 'ciclo.xlsx');
const WORD = new File(['PK'], 'cuadernillo.docx');

const UNDER_REVIEW: SubmissionDto = {
  ...FIRST_SUBMISSION,
  status: 'UNDER_REVIEW',
  review: null,
};
const REVIEWING_BOOKLET: BookletDto = {
  ...SUBMITTED_BOOKLET,
  nextSubmission: null,
  submissions: [{ number: 1, version: 1, status: 'UNDER_REVIEW' }],
};
const BRANCH_REPORTED: BookletDto = {
  ...READY_BOOKLET,
  branchUpdatePending: true,
  submissionBlocker: 'BRANCH_UPDATE_PENDING',
};
const BRANCH_MISSING: BookletDto = {
  ...READY_BOOKLET,
  leaderCurrentBranch: null,
  submissionBlocker: 'BRANCH_MISSING',
};
const WITHOUT_ADVISOR: BookletDto = {
  ...SUBMITTED_BOOKLET,
  status: 'AWAITING_ADVISOR',
  advisory: TERMINATED_ADVISORY,
  nextSubmission: null,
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

describe('SubmissionsPage', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let root: HTMLElement;
  let maxFileSizeMb: number;

  beforeAll(polyfillDialog);

  it('el asesor consulta el motivo del cierre en los envíos', async () => {
    const { booklet } = CLOSED_NOT_APPROVED_BOOKLET_DETAIL;
    await load(ADVISOR_ID, booklet);
    expect(byTestId('submission-notice')?.textContent).toContain(booklet.closure!.reason);
  });

  beforeEach(() => {
    maxFileSizeMb = 50;
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'formacion/cuadernillo', children: BOOKLET_ROUTES }],
          withComponentInputBinding(),
        ),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAX_FILE_SIZE_MB, useFactory: () => maxFileSizeMb },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function settle(): Promise<void> {
    harness.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  }

  function flush(booklet: BookletDto, submissions: readonly SubmissionDto[]): void {
    http.expectOne({ method: 'GET', url: BOOKLET_URL }).flush(booklet);
    http.expectOne({ method: 'GET', url: SUBMISSIONS_URL }).flush(submissions);
  }

  async function open(
    personId: number,
    url = PAGE,
    roles: AuthRoleCode[] = [],
  ): Promise<void> {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId,
      username: 'x',
      email: 'x@example.com',
      roles,
      displayName: 'x',
    });
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    root = harness.routeNativeElement!.parentElement!;
    await settle();
  }

  async function load(
    personId: number,
    booklet: BookletDto,
    submissions: readonly SubmissionDto[] = [],
    url = PAGE,
    roles: AuthRoleCode[] = [],
  ): Promise<void> {
    await open(personId, url, roles);
    flush(booklet, submissions);
    await settle();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  function button(testId: string): HTMLButtonElement {
    return byTestId(testId)!.querySelector<HTMLButtonElement>('button')!;
  }

  async function click(testId: string): Promise<void> {
    button(testId).click();
    await settle();
  }

  async function pick(inputId: string, ...files: File[]): Promise<void> {
    const input = root.querySelector<HTMLInputElement>(`#${inputId}`)!;
    Object.defineProperty(input, 'files', { value: files, configurable: true });
    input.dispatchEvent(new Event('change'));
    await settle();
  }

  async function confirmBranch(): Promise<void> {
    byTestId('branch-confirm')!.querySelector('input')!.click();
    await settle();
  }

  async function fillAndSend(): Promise<TestRequest> {
    await pick('submission-booklet', PDF);
    await pick('submission-program-cycle', EXCEL);
    await click('submission-send');
    return http.expectOne({ method: 'POST', url: SUBMISSIONS_URL });
  }

  /** Mensaje de error del campo de archivo, enlazado con `aria-describedby`. */
  function fieldError(inputId: string): string | null {
    return root.querySelector(`#${inputId}-error`)?.textContent ?? null;
  }

  function cards(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="submission-card"]'));
  }

  function notice(): string | null {
    return byTestId('submission-notice')?.getAttribute('data-notice') ?? null;
  }

  function toastKinds(): string[] {
    return TestBed.inject(NotificationToastService)
      .toasts()
      .map((toast) => toast.kind);
  }

  describe('primer envío', () => {
    it('muestra al asesor la rama actual y la guía del nivel', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);

      expect(byTestId('submission-form')).not.toBeNull();
      expect(byTestId('current-branch')?.textContent).toContain('Lobatos');
      expect(byTestId('submission-guide')?.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('envía los archivos con la rama confirmada, avisa con un toast y actualiza el estado', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);
      await confirmBranch();
      await pick('submission-attachments', WORD);
      const request = await fillAndSend();
      const form = request.request.body as FormData;
      expect(form.get('expectedNumber')).toBe('1');
      expect(form.get('expectedVersion')).toBe('1');
      expect(form.get('confirmedBranchCode')).toBe('CUBS');
      expect(form.getAll('attachments')).toHaveLength(1);

      request.flush(UNDER_REVIEW, { status: 201, statusText: 'Created' });
      await settle();
      expect(toastKinds()).toEqual(['success']);
      flush(REVIEWING_BOOKLET, [UNDER_REVIEW]);
      await settle();
      expect(byTestId('submission-form')).toBeNull();
      expect(notice()).toBe('under-review');
      expect(cards()).toHaveLength(1);
    });

    it('muestra el progreso y no envía dos veces, tampoco mientras se actualiza', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);
      await confirmBranch();
      const request = await fillAndSend();
      request.event({ type: HttpEventType.UploadProgress, loaded: 40, total: 100 });
      await settle();
      expect(root.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('40');
      expect(button('submission-send').disabled).toBe(true);
      await click('submission-send');

      request.flush(UNDER_REVIEW, { status: 201, statusText: 'Created' });
      await settle();
      expect(button('submission-send').disabled).toBe(true);
      await click('submission-send');
      http.expectNone({ method: 'POST', url: SUBMISSIONS_URL });
      flush(REVIEWING_BOOKLET, [UNDER_REVIEW]);
      await settle();
    });

    it('no envía si falta la rama o un archivo obligatorio y lo indica en cada campo', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);
      expect(fieldError('submission-booklet')).toBeNull();
      await click('submission-send');
      expect(byTestId('branch-error')).not.toBeNull();
      expect(fieldError('submission-booklet')).not.toBeNull();
      expect(fieldError('submission-program-cycle')).not.toBeNull();

      await confirmBranch();
      await pick('submission-booklet', PDF);
      await click('submission-send');
      expect(byTestId('branch-error')).toBeNull();
      expect(fieldError('submission-booklet')).toBeNull();
      expect(fieldError('submission-program-cycle')).not.toBeNull();
      http.expectNone(SUBMISSIONS_URL);
    });

    it('rechaza un Word como cuadernillo y un archivo que supera el límite', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);
      await pick('submission-booklet', WORD);
      expect(fieldError('submission-booklet')).toContain(WORD.name);

      const big = new File(['x'], 'grande.xlsx');
      Object.defineProperty(big, 'size', { value: 51 * 1024 * 1024 });
      await pick('submission-program-cycle', big);
      expect(fieldError('submission-program-cycle')).toContain('50');
    });

    it('el límite de todos los archivos sale del valor configurado en la app', async () => {
      maxFileSizeMb = 7;
      await load(ADVISOR_ID, READY_BOOKLET);

      for (const id of ['submission-booklet', 'submission-program-cycle', 'submission-attachments']) {
        expect(root.querySelector(`#${id}-hint`)?.textContent).toContain('7 MB');
      }
    });

    it('si la API rechaza un archivo muestra el motivo y conserva lo elegido', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);
      await confirmBranch();
      const request = await fillAndSend();
      const detail = 'El ciclo de programa no es un Excel válido.';
      request.flush({ detail }, { status: 400, statusText: 'Bad Request' });
      await settle();

      expect(byTestId('submission-error')?.textContent).toContain(detail);
      expect(root.querySelectorAll('[data-testid="file-upload-item"]')).toHaveLength(2);
      expect(button('submission-send').disabled).toBe(false);
    });

    it.each(['out-of-sequence', 'branch-update-pending'])(
      'ante 409 %s avisa y actualiza el estado',
      async (reason) => {
        await load(ADVISOR_ID, READY_BOOKLET);
        await confirmBranch();
        const request = await fillAndSend();
        request.flush(
          { type: `urn:dsc:submission:${reason}` },
          { status: 409, statusText: 'Conflict' },
        );
        await settle();

        expect(toastKinds()).toEqual(['error']);
        flush(REVIEWING_BOOKLET, [UNDER_REVIEW]);
        await settle();
        expect(byTestId('submission-form')).toBeNull();
      },
    );

    it('si la rama cambia al actualizar hay que confirmarla otra vez', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);
      await confirmBranch();
      const request = await fillAndSend();
      request.flush({ detail: 'La rama cambió.' }, { status: 409, statusText: 'Conflict' });
      await settle();
      flush({ ...READY_BOOKLET, leaderCurrentBranch: { code: 'ROVERS', name: 'Rovers' } }, []);
      await settle();

      expect(byTestId('current-branch')?.textContent).toContain('Rovers');
      await click('submission-send');
      expect(byTestId('branch-error')).not.toBeNull();
    });

    it('avisa que la rama es incorrecta solo al confirmarlo y después no deja enviar', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);
      await click('incorrect-branch');
      http.expectNone(BRANCH_URL);
      await click('incorrect-branch-confirm');
      const request = http.expectOne({ method: 'POST', url: BRANCH_URL });
      expect(request.request.body).toEqual({ branchCode: 'CUBS' });
      request.flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(toastKinds()).toEqual(['success']);
      flush(BRANCH_REPORTED, []);
      await settle();
      expect(byTestId('submission-form')).toBeNull();
      expect(notice()).toBe('branch-pending');
    });

    it('si falla el aviso lo explica en el diálogo, sin toast, y se limpia al reabrir', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);
      await click('incorrect-branch');
      await click('incorrect-branch-confirm');
      http.expectOne({ method: 'POST', url: BRANCH_URL }).flush({ detail: 'Servicio no disponible.' }, { status: 500, statusText: 'Error' });
      await settle();

      expect(root.querySelector('dialog[open] [role="alert"]')!.textContent).toContain('Servicio no disponible.');
      expect(toastKinds()).toEqual([]);

      await click('incorrect-branch-cancel');
      await click('incorrect-branch');
      expect(root.querySelector('dialog[open]')).not.toBeNull();
      expect(root.querySelector('dialog[open] [role="alert"]')).toBeNull();
    });

    it('si la rama ya es otra al avisar, lo explica y muestra la rama vigente', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);
      await click('incorrect-branch');
      await click('incorrect-branch-confirm');
      http
        .expectOne({ method: 'POST', url: BRANCH_URL })
        .flush(
          { type: 'urn:dsc:submission:branch-mismatch' },
          { status: 409, statusText: 'Conflict' },
        );
      await settle();
      flush({ ...READY_BOOKLET, leaderCurrentBranch: { code: 'ROVERS', name: 'Rovers' } }, []);
      await settle();

      const [toast] = TestBed.inject(NotificationToastService).toasts();
      expect(toast?.kind).toBe('error');
      expect(toast?.message).toContain('rama');
      expect(root.querySelector('dialog[open]')).toBeNull();
      expect(byTestId('current-branch')?.textContent).toContain('Rovers');
    });

    it('avisa sobre la rama que vio el asesor aunque cambie con el diálogo abierto', async () => {
      await load(ADVISOR_ID, READY_BOOKLET);
      await click('incorrect-branch');
      await harness.navigateByUrl(`${PAGE}?envio=301`);
      await settle();
      flush({ ...READY_BOOKLET, leaderCurrentBranch: { code: 'ROVERS', name: 'Rovers' } }, []);
      await settle();

      await click('incorrect-branch-confirm');

      const request = http.expectOne({ method: 'POST', url: BRANCH_URL });
      expect(request.request.body).toEqual({ branchCode: 'CUBS' });
    });

    it('sin rama actual del dirigente no se puede enviar', async () => {
      await load(ADVISOR_ID, BRANCH_MISSING);

      expect(byTestId('submission-form')).toBeNull();
      expect(notice()).toBe('branch-missing');
    });
  });

  describe('retirar el aviso de rama incorrecta', () => {
    it('el asesor lo retira solo al confirmarlo y vuelve a poder enviar', async () => {
      await load(ADVISOR_ID, BRANCH_REPORTED);
      await click('withdraw-branch-report');
      http.expectNone(BRANCH_URL);
      await click('withdraw-branch-report-confirm');
      http
        .expectOne({ method: 'DELETE', url: BRANCH_URL })
        .flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(toastKinds()).toEqual(['success']);
      flush(READY_BOOKLET, []);
      await settle();
      expect(notice()).toBeNull();
      expect(byTestId('withdraw-branch-report')).toBeNull();
      expect(byTestId('submission-form')).not.toBeNull();
    });

    it('al cancelar no retira nada', async () => {
      await load(ADVISOR_ID, BRANCH_REPORTED);
      await click('withdraw-branch-report');
      expect(root.querySelector('dialog[open]')).not.toBeNull();
      await click('withdraw-branch-report-cancel');

      expect(root.querySelector('dialog[open]')).toBeNull();
      http.expectNone(BRANCH_URL);
    });

    it('si falla lo explica en el diálogo, permite reintentar y se limpia al reabrir', async () => {
      await load(ADVISOR_ID, BRANCH_REPORTED);
      await click('withdraw-branch-report');
      await click('withdraw-branch-report-confirm');
      http
        .expectOne({ method: 'DELETE', url: BRANCH_URL })
        .flush(null, { status: 500, statusText: 'Error' });
      await settle();

      expect(toastKinds()).toEqual([]);
      expect(root.querySelector('dialog[open] [role="alert"]')).not.toBeNull();
      expect(button('withdraw-branch-report-confirm').disabled).toBe(false);

      await click('withdraw-branch-report-cancel');
      await click('withdraw-branch-report');
      expect(root.querySelector('dialog[open]')).not.toBeNull();
      expect(root.querySelector('dialog[open] [role="alert"]')).toBeNull();
    });

    it('si ya no es el asesor vigente lo avisa y actualiza la pantalla', async () => {
      await load(ADVISOR_ID, BRANCH_REPORTED);
      await click('withdraw-branch-report');
      await click('withdraw-branch-report-confirm');
      http
        .expectOne({ method: 'DELETE', url: BRANCH_URL })
        .flush(null, { status: 403, statusText: 'Forbidden' });
      await settle();

      expect(toastKinds()).toEqual(['error']);
      flush({ ...WITHOUT_ADVISOR, branchUpdatePending: true }, []);
      await settle();
      expect(byTestId('withdraw-branch-report')).toBeNull();
    });

    it.each([
      ['dirigente', LEADER_ID],
      ['revisor', REVIEWER_ID],
    ])('el %s no puede retirarlo', async (_rol, personId) => {
      await load(personId, BRANCH_REPORTED);

      expect(notice()).toBe('branch-pending');
      expect(byTestId('withdraw-branch-report')).toBeNull();
    });
  });

  describe('sin vínculo aceptado', () => {
    it.each([
      ['terminado', TERMINATED_ADVISORY],
      ['rechazado', REJECTED_ADVISORY],
      ['inexistente', null],
    ])('con el vínculo %s explica que falta un asesor e invita al dirigente a elegirlo', async (_caso, advisory) => {
      await load(LEADER_ID, { ...WITHOUT_ADVISOR, advisory }, [FIRST_SUBMISSION]);

      expect(notice()).toBe('advisor-missing');
      expect(byTestId('state-card-cta')?.getAttribute('href')).toBe('/formacion/cuadernillo');
      expect(cards()).toHaveLength(1);
    });

    it('con una solicitud sin responder indica a quién se espera y no invita a elegir otro', async () => {
      await load(LEADER_ID, NEW_BOOKLET);

      expect(notice()).toBe('advisor-pending');
      expect(byTestId('submission-notice')?.textContent).toContain('Luis Paz');
      expect(byTestId('state-card-cta')).toBeNull();
    });

    it('lo explica también con un envío todavía en revisión', async () => {
      await load(LEADER_ID, { ...REVIEWING_BOOKLET, status: 'AWAITING_ADVISOR', advisory: null }, [
        UNDER_REVIEW,
      ]);

      expect(notice()).toBe('advisor-missing');
    });

    it('a quien solo consulta no le ofrece elegir asesor', async () => {
      await load(REVIEWER_ID, WITHOUT_ADVISOR);

      expect(notice()).toBe('advisor-missing');
      expect(byTestId('state-card-cta')).toBeNull();
    });
  });

  describe('segundo envío y reenvíos', () => {
    it('el asesor lo hace aunque el dirigente ya no tenga una rama actual', async () => {
      await load(ADVISOR_ID, { ...SUBMITTED_BOOKLET, leaderCurrentBranch: null }, [
        FIRST_SUBMISSION,
      ]);

      expect(notice()).toBeNull();
      expect(byTestId('submission-form')).not.toBeNull();
    });

    it('no pide la rama y envía el número y la versión siguientes', async () => {
      const booklet: BookletDto = {
        ...SUBMITTED_BOOKLET,
        nextSubmission: { number: 2, version: 2, available: true },
        submissions: [...SUBMITTED_BOOKLET.submissions, { number: 2, version: 1, status: 'OBSERVED' }],
      };
      await load(ADVISOR_ID, booklet, [FIRST_SUBMISSION, SECOND_SUBMISSION]);
      expect(byTestId('branch-confirm')).toBeNull();

      const request = await fillAndSend();
      const form = request.request.body as FormData;
      expect(form.get('expectedNumber')).toBe('2');
      expect(form.get('expectedVersion')).toBe('2');
      expect(form.has('confirmedBranchCode')).toBe(false);
      request.flush({ detail: 'x' }, { status: 400, statusText: 'Bad Request' });
      await settle();
    });

    it('fuera de plazo lo informa y permite enviar', async () => {
      await load(ADVISOR_ID, {
        ...SUBMITTED_BOOKLET,
        keyDates: {
          ...SUBMITTED_BOOKLET.keyDates!,
          secondSubmission: { date: '2027-05-08', status: 'OVERDUE', overdue: true },
        },
      });

      expect(byTestId('submission-deadline')?.getAttribute('data-overdue')).toBe('true');
      expect(button('submission-send').disabled).toBe(false);
    });
  });

  describe('tercer envío', () => {
    async function loadThird(
      check: ModuleCheckDto = PRESENTABLE_CHECK,
      booklet: BookletDto = THIRD_ENABLED_BOOKLET,
    ): Promise<void> {
      await load(ADVISOR_ID, booklet);
      http.expectOne({ method: 'GET', url: MODULES_URL }).flush(check);
      await settle();
    }

    function moduleBox(id: number): HTMLInputElement | null {
      return root.querySelector(`[data-module-id="${id}"] input`);
    }

    async function toggle(id: number): Promise<void> {
      moduleBox(id)!.click();
      await settle();
    }

    function result(): string | null {
      return byTestId('module-selection-result')?.getAttribute('data-meets-requirement') ?? null;
    }

    function sentModules(request: TestRequest): FormDataEntryValue[] {
      return (request.request.body as FormData).getAll('presentedModuleIds');
    }

    it('preselecciona todos los módulos presentables y los envía', async () => {
      await loadThird();
      expect(moduleBox(10)?.checked).toBe(true);
      expect(moduleBox(11)?.checked).toBe(true);
      expect(result()).toBe('true');
      expect(byTestId('module-selection-warning')).toBeNull();
      expect(byTestId('submission-deadline')?.textContent).toContain('dom 30/01/28');

      const request = await fillAndSend();
      expect((request.request.body as FormData).get('expectedNumber')).toBe('3');
      expect(sentModules(request)).toEqual(['10', '11']);
    });

    it('recalcula el cotejo al cambiar la selección; si no cumple avisa y deja enviar', async () => {
      await loadThird();
      await toggle(11);
      expect(result()).toBe('false');
      expect(byTestId('module-selection-warning')).not.toBeNull();
      await toggle(11);
      expect(result()).toBe('true');
      await toggle(11);

      expect(sentModules(await fillAndSend())).toEqual(['10']);
    });

    it('sin módulos presentables lo explica y deja enviar', async () => {
      await loadThird({ ...INSUFFICIENT_CHECK, modules: [], mandatoryCount: 0, totalCount: 0 });

      expect(byTestId('no-presentable-modules')).not.toBeNull();
      expect(result()).toBe('false');
      expect(sentModules(await fillAndSend())).toEqual([]);
    });

    it('sin requisito configurado no dice si cumple ni avisa', async () => {
      await loadThird({ ...PRESENTABLE_CHECK, requirement: null, meetsRequirement: null });

      expect(result()).toBe('unknown');
      expect(byTestId('module-selection-warning')).toBeNull();
      expect(byTestId('requirement-not-configured')).not.toBeNull();
      expect(button('submission-send').disabled).toBe(false);
    });

    it('si un módulo dejó de ser presentable recarga la lista y conserva lo demás', async () => {
      const extra = { ...PRESENTABLE_CHECK.modules[1]!, moduleId: 12, name: 'Fogones' };
      await loadThird({ ...PRESENTABLE_CHECK, modules: [...PRESENTABLE_CHECK.modules, extra] });
      await toggle(12);
      const request = await fillAndSend();
      request.flush(
        { type: 'urn:dsc:submission:module-not-presentable' },
        { status: 400, statusText: 'Bad Request' },
      );
      await settle();

      expect(byTestId('submission-error')).not.toBeNull();
      expect(button('submission-send').disabled).toBe(true);
      http
        .expectOne(MODULES_URL)
        .flush({ ...PRESENTABLE_CHECK, modules: [PRESENTABLE_CHECK.modules[0]!, extra] });
      await settle();
      expect(moduleBox(10)?.checked).toBe(true);
      expect(moduleBox(11)).toBeNull();
      expect(moduleBox(12)?.checked).toBe(false);
      expect(root.querySelectorAll('[data-testid="file-upload-item"]')).toHaveLength(2);

      await click('submission-send');
      const retry = http.expectOne({ method: 'POST', url: SUBMISSIONS_URL });
      expect(sentModules(retry)).toEqual(['10']);
    });

    it('no deja enviar hasta cargar los módulos y permite reintentar', async () => {
      await load(ADVISOR_ID, THIRD_ENABLED_BOOKLET);
      expect(button('submission-send').disabled).toBe(true);
      http.expectOne(MODULES_URL).flush(null, { status: 500, statusText: 'Error' });
      await settle();
      expect(byTestId('modules-error')).not.toBeNull();
      expect(button('submission-send').disabled).toBe(true);

      await click('modules-retry');
      http.expectOne(MODULES_URL).flush(PRESENTABLE_CHECK);
      await settle();
      expect(byTestId('modules-error')).toBeNull();
      expect(button('submission-send').disabled).toBe(false);
    });

    it('un reenvío vuelve a elegir módulos', async () => {
      await loadThird(PRESENTABLE_CHECK, {
        ...THIRD_ENABLED_BOOKLET,
        nextSubmission: { number: 3, version: 2, available: true },
      });

      expect(moduleBox(10)?.checked).toBe(true);
      const request = await fillAndSend();
      expect((request.request.body as FormData).get('expectedVersion')).toBe('2');
      expect(sentModules(request)).toEqual(['10', '11']);
    });

    it('en los demás envíos no pide módulos', async () => {
      await load(ADVISOR_ID, SUBMITTED_BOOKLET);

      http.expectNone(MODULES_URL);
      expect(byTestId('module-selection')).toBeNull();
    });

    it.each([
      ['asesor', ADVISOR_ID],
      ['dirigente', LEADER_ID],
    ])('el %s ve el cotejo guardado con el envío', async (_rol, personId) => {
      await load(personId, { ...THIRD_ENABLED_BOOKLET, nextSubmission: null }, [
        { ...THIRD_SUBMISSION, moduleCheck: INSUFFICIENT_CHECK },
        SECOND_SUBMISSION,
      ]);

      const check = byTestId('submission-module-check', cards()[0]);
      expect(check?.getAttribute('data-meets-requirement')).toBe('false');
      expect(check?.querySelectorAll('[data-testid="presented-module"]')).toHaveLength(1);
      expect(byTestId('submission-module-check', cards()[1])).toBeNull();
    });
  });

  describe('versiones y consulta', () => {
    it('lista las versiones de la más reciente a la más antigua con observaciones y plazo', async () => {
      const resend: SubmissionDto = { ...SECOND_SUBMISSION, id: 302, version: 2, isLate: false };
      await load(LEADER_ID, SUBMITTED_BOOKLET, [FIRST_SUBMISSION, SECOND_SUBMISSION, resend]);

      expect(cards().map((card) => card.getAttribute('data-submission-id'))).toEqual([
        '302',
        '301',
        '300',
      ]);
      expect(byTestId('submission-late', cards()[1])).not.toBeNull();
      expect(byTestId('submission-late', cards()[0])).toBeNull();
      expect(byTestId('file-observation', cards()[2])?.textContent).toContain('tercera reunión');
    });

    it.each([
      ['asesor', ADVISOR_ID],
      ['dirigente', LEADER_ID],
    ])(
      'el %s ve las observaciones agrupadas por archivo en cada versión, incluidas las anteriores',
      async (_rol, personId) => {
        const secondObserved: SubmissionDto = {
          ...SECOND_SUBMISSION,
          id: 301,
          number: 2,
          version: 1,
          status: 'OBSERVED',
          files: [
            {
              id: 10,
              fileId: 601,
              kind: 'BOOKLET',
              name: 'cuadernillo-v1.pdf',
              sizeBytes: 1_048_576,
              observation: 'Completar la entrevista 3.',
            },
            {
              id: 11,
              fileId: 602,
              kind: 'PROGRAM_CYCLE',
              name: 'ciclo-v1.xlsx',
              sizeBytes: 40_960,
            },
            {
              id: 12,
              fileId: 603,
              kind: 'ATTACHMENT',
              name: 'anexo-v1.pdf',
              sizeBytes: 12_000,
              observation: 'Falta firma del jefe de grupo.',
            },
          ],
          review: {
            result: 'OBSERVED',
            reviewer: { personId: REVIEWER_ID, fullName: 'Rita Paz' },
            finishedAt: '2027-05-25T15:00:00Z',
          },
        };
        const secondApproved: SubmissionDto = {
          ...SECOND_SUBMISSION,
          id: 302,
          number: 2,
          version: 2,
          status: 'APPROVED',
          isLate: false,
          files: [
            {
              id: 20,
              fileId: 701,
              kind: 'BOOKLET',
              name: 'cuadernillo-v2.pdf',
              sizeBytes: 1_100_000,
            },
          ],
          review: {
            result: 'APPROVED',
            reviewer: { personId: REVIEWER_ID, fullName: 'Rita Paz' },
            finishedAt: '2027-06-01T15:00:00Z',
          },
        };

        await load(personId, SUBMITTED_BOOKLET, [
          FIRST_SUBMISSION,
          secondObserved,
          secondApproved,
        ]);

        const [latestCard, previousSecondCard, firstCard] = cards();
        expect(byTestId('submission-observations-summary', latestCard!)?.getAttribute('data-observation-count')).toBe('0');
        expect(byTestId('file-no-observation', latestCard!)).not.toBeNull();

        expect(
          byTestId('submission-observations-summary', previousSecondCard!)?.getAttribute(
            'data-observation-count',
          ),
        ).toBe('2');
        const prevFiles = Array.from(
          previousSecondCard!.querySelectorAll<HTMLElement>('[data-testid="submission-file"]'),
        );
        expect(prevFiles.map((el) => el.getAttribute('data-file-id'))).toEqual(['10', '11', '12']);
        expect(byTestId('file-observation', prevFiles[0]!)?.textContent).toContain('entrevista 3');
        expect(byTestId('file-observation', prevFiles[1]!)).toBeNull();
        expect(byTestId('file-no-observation', prevFiles[1]!)).not.toBeNull();
        expect(byTestId('file-observation', prevFiles[2]!)?.textContent).toContain('firma');

        expect(
          byTestId('submission-observations-summary', firstCard!)?.getAttribute(
            'data-observation-count',
          ),
        ).toBe('1');
        const firstFiles = Array.from(
          firstCard!.querySelectorAll<HTMLElement>('[data-testid="submission-file"]'),
        );
        expect(byTestId('file-no-observation', firstFiles[0]!)).not.toBeNull();
        expect(byTestId('file-observation', firstFiles[1]!)?.textContent).toContain('tercera reunión');
      },
    );

    it('en un envío todavía en revisión no muestra resumen de observaciones', async () => {
      await load(LEADER_ID, REVIEWING_BOOKLET, [UNDER_REVIEW]);

      expect(byTestId('submission-observations-summary')).toBeNull();
      expect(byTestId('file-no-observation')).toBeNull();
    });

    it.each([
      ['dirigente', LEADER_ID],
      ['revisor', REVIEWER_ID],
    ])('el %s solo consulta', async (_rol, personId) => {
      await load(personId, SUBMITTED_BOOKLET, [FIRST_SUBMISSION]);

      expect(byTestId('submission-form')).toBeNull();
      expect(notice()).toBe('waiting-advisor');
      expect(cards()).toHaveLength(1);
    });

    it.each<AuthRoleCode>(['DISTRICT_TRAINING_MANAGER', 'ADULT_RESOURCES_COORDINATOR'])(
      'el rol %s consulta versiones, observaciones y descargas sin acciones del asesor',
      async (role) => {
        const booklet: BookletDto = { ...SUBMITTED_BOOKLET, advisory: ACCEPTED_ADVISORY };
        await load(SUPERVISOR_ID, booklet, [FIRST_SUBMISSION], PAGE, [role]);

        expect(cards()).toHaveLength(1);
        expect(byTestId('file-observation')).not.toBeNull();
        expect(byTestId('file-download')).not.toBeNull();
        expect(byTestId('submission-form')).toBeNull();
        expect(byTestId('state-card-cta')).toBeNull();
      },
    );

    it.each([
      ['asesor', ADVISOR_ID],
      ['dirigente', LEADER_ID],
    ])('con el tercer envío aprobado el %s ve que falta confirmar el nivel', async (_rol, personId) => {
      await load(personId, {
        ...THIRD_ENABLED_BOOKLET,
        status: 'THIRD_SUBMISSION_APPROVED',
        nextSubmission: null,
        submissions: [
          ...THIRD_ENABLED_BOOKLET.submissions,
          { number: 3, version: 1, status: 'APPROVED' },
        ],
      });

      expect(notice()).toBe('awaiting-confirmation');
      expect(byTestId('submission-form')).toBeNull();
    });

    it('un asesor cuyo vínculo terminó solo consulta', async () => {
      await load(ADVISOR_ID, {
        ...READY_BOOKLET,
        advisory: { ...READY_BOOKLET.advisory!, status: 'TERMINATED' },
      });

      expect(byTestId('submission-form')).toBeNull();
    });

    it.each([
      ['registrarla', BRANCH_MISSING, 'branch-missing'],
      ['actualizarla', BRANCH_REPORTED, 'branch-pending'],
    ])('enlaza al dirigente con su historial de rama si debe %s', async (_caso, booklet, id) => {
      await load(LEADER_ID, booklet);

      expect(notice()).toBe(id);
      expect(byTestId('state-card-cta')?.getAttribute('href')).toBe('/perfil/historial');
    });

    it('descarga un archivo con su nombre y avisa si falla', async () => {
      const saved: string[] = [];
      URL.createObjectURL ??= () => '';
      URL.revokeObjectURL ??= () => undefined;
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        saved.push(this.download);
      });
      await load(LEADER_ID, SUBMITTED_BOOKLET, [FIRST_SUBMISSION]);

      await click('file-download');
      http.expectOne('/api/v1/files/501').flush(new Blob(['%PDF']));
      await settle();
      expect(saved).toEqual(['cuadernillo.pdf']);

      await click('file-download');
      http
        .expectOne('/api/v1/files/501')
        .flush(new Blob(['{}']), { status: 404, statusText: 'Not Found' });
      await settle();
      expect(toastKinds()).toEqual(['error']);
      vi.restoreAllMocks();
    });
  });

  it('al cambiar de cuadernillo cancela la descarga en curso y habilita las nuevas', async () => {
    await load(LEADER_ID, SUBMITTED_BOOKLET, [FIRST_SUBMISSION]);
    await click('file-download');
    const pending = http.expectOne('/api/v1/files/501');

    await harness.navigateByUrl('/formacion/cuadernillo/6/envios');
    await settle();
    http.expectOne('/api/v1/booklets/6').flush({ ...SUBMITTED_BOOKLET, id: 6 });
    http.expectOne('/api/v1/booklets/6/submissions').flush([FIRST_SUBMISSION]);
    await settle();

    expect(pending.cancelled).toBe(true);
    expect(button('file-download').disabled).toBe(false);
  });

  describe('?envio=id', () => {
    it('destaca el envío enlazado', async () => {
      await load(LEADER_ID, SUBMITTED_BOOKLET, [FIRST_SUBMISSION, SECOND_SUBMISSION], `${PAGE}?envio=300`);

      const highlighted = root.querySelectorAll('[data-highlighted="true"]');
      expect(Array.from(highlighted, (el) => el.getAttribute('data-submission-id'))).toEqual(['300']);
      expect(byTestId('submission-not-found')).toBeNull();
    });

    it('al cambiar con la pantalla abierta actualiza sin perder los archivos elegidos', async () => {
      await load(ADVISOR_ID, SUBMITTED_BOOKLET, [FIRST_SUBMISSION]);
      await pick('submission-booklet', PDF);

      await harness.navigateByUrl(`${PAGE}?envio=301`);
      await settle();
      expect(byTestId('submission-not-found')).toBeNull();
      flush(SUBMITTED_BOOKLET, [FIRST_SUBMISSION, SECOND_SUBMISSION]);
      await settle();

      expect(root.querySelector('[data-highlighted="true"]')?.getAttribute('data-submission-id')).toBe(
        '301',
      );
      expect(root.querySelectorAll('[data-testid="file-upload-item"]')).toHaveLength(1);
    });

    it('avisa si el envío enlazado no existe', async () => {
      await load(LEADER_ID, SUBMITTED_BOOKLET, [FIRST_SUBMISSION], `${PAGE}?envio=999`);

      expect(byTestId('submission-not-found')).not.toBeNull();
    });
  });

  describe('errores de carga', () => {
    it('permite reintentar ante un fallo del servidor', async () => {
      await open(ADVISOR_ID);
      http.expectOne(SUBMISSIONS_URL);
      http.expectOne(BOOKLET_URL).flush(null, { status: 500, statusText: 'Error' });
      await settle();

      await click('submissions-retry');
      flush(READY_BOOKLET, []);
      await settle();
      expect(byTestId('submission-form')).not.toBeNull();
    });

    it.each([403, 404])('ante %i informa sin ofrecer reintento', async (status) => {
      await open(ADVISOR_ID);
      http.expectOne(SUBMISSIONS_URL);
      http.expectOne(BOOKLET_URL).flush({}, { status, statusText: 'Error' });
      await settle();

      expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
      expect(byTestId('submissions-retry')).toBeNull();
    });

    it('con un identificador inválido no consulta la API', async () => {
      await open(ADVISOR_ID, '/formacion/cuadernillo/abc/envios');

      expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    });
  });
});
