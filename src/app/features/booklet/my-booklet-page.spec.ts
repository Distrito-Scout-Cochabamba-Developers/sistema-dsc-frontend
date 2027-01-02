import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { SubmissionBlocker } from '@core/models/submission-blocker';
import { NotificationToastService } from '@core/services/notification-toast.service';

import {
  CLOSED_NOT_APPROVED_BOOKLET_DETAIL,
  NEW_BOOKLET,
  CANCELLED_ADVISORY,
  READY_BOOKLET,
  REJECTED_ADVISORY,
  REQUESTED_ADVISORY,
  SUBMITTED_BOOKLET,
  TERMINATED_ADVISORY,
} from './booklet.fixtures';
import type { BookletDto, MyBookletsDto, TrainingAdvisorDto } from './booklet.models';
import { MyBookletPage } from './my-booklet-page';

const MINE_URL = '/api/v1/me/booklets';
const ADVISORS_URL = '/api/v1/training-advisors';
const SEARCH_DEBOUNCE_MS = 300;

const LUIS: TrainingAdvisorDto = { personId: 7, fullName: 'Luis Paz', scoutGroup: 'San Andrés' };
const RITA: TrainingAdvisorDto = { personId: 11, fullName: 'Rita Paz' };

const CAN_START: MyBookletsDto = {
  start: { canStart: true, levelCode: 'IM I-II', levelName: 'Insignia de Madera I-II' },
  booklets: [],
};

const STARTED: MyBookletsDto = {
  start: { canStart: false, blockedReason: 'THIRD_SUBMISSION_REQUIRED' },
  booklets: [NEW_BOOKLET],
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

describe('MyBookletPage', () => {
  let fixture: ComponentFixture<MyBookletPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeAll(polyfillDialog);

  it('muestra al dirigente el motivo de cierre sin ofrecer terminar la asesoría', async () => {
    const { booklet } = CLOSED_NOT_APPROVED_BOOKLET_DETAIL;
    await load({ ...CAN_START, booklets: [booklet] });
    expect(byTestId('booklet-closure-reason')?.textContent).toContain(booklet.closure!.reason);
    expect(byTestId('terminate-advisory-action')).toBeNull();
  });

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(MyBookletPage);
    http = TestBed.inject(HttpTestingController);
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  }

  async function load(response: MyBookletsDto): Promise<void> {
    await settle();
    http.expectOne({ method: 'GET', url: MINE_URL }).flush(response);
    await settle();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  async function click(testId: string): Promise<void> {
    byTestId(testId)!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();
  }

  function cards(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="booklet-card"]'));
  }

  function expectBranchNotice(card: HTMLElement | undefined, blocker: SubmissionBlocker): void {
    const notice = byTestId('branch-notice', card);
    expect(notice?.dataset['blocker']).toBe(blocker);
    expect(notice?.querySelector('a')?.getAttribute('href')).toBe('/perfil/historial');
  }

  function options(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[role="option"]'));
  }

  function combobox(): HTMLInputElement {
    return root.querySelector<HTMLInputElement>('[role="combobox"]')!;
  }

  function dialogOpen(): boolean {
    return root.querySelector('dialog')?.hasAttribute('open') ?? false;
  }

  function toastKinds(): string[] {
    return TestBed.inject(NotificationToastService)
      .toasts()
      .map((toast) => toast.kind);
  }

  async function openPicker(advisors: readonly TrainingAdvisorDto[] = [LUIS, RITA]): Promise<void> {
    await load(CAN_START);
    await click('empty-state-action');
    http.expectOne(ADVISORS_URL).flush(advisors);
    await settle();
  }

  async function chooseLuis(): Promise<void> {
    await openPicker();
    combobox().dispatchEvent(new Event('focus'));
    await settle();
    options()[0]!.click();
    await settle();
  }

  describe('estado', () => {
    it('muestra la carga y después el nivel que corresponde, sin poder elegirlo', async () => {
      await settle();
      expect(byTestId('skeleton')).not.toBeNull();
      http.expectOne(MINE_URL).flush(CAN_START);
      await settle();

      expect(byTestId('skeleton')).toBeNull();
      expect(byTestId('empty-state-title')?.textContent).toContain('Insignia de Madera I-II');
      expect(root.querySelector('select, [role="radio"]')).toBeNull();
      expect(cards()).toHaveLength(0);
    });

    it.each(['LEVEL_COMPLETED', 'THIRD_SUBMISSION_REQUIRED', 'BOOKLET_ACTIVE'] as const)(
      'explica por qué no puede iniciar: %s',
      async (blockedReason) => {
        await load({ start: { canStart: false, blockedReason }, booklets: [] });

        expect(byTestId('start-blocked')?.getAttribute('data-reason')).toBe(blockedReason);
        expect(byTestId('empty-state')).toBeNull();
        expect(byTestId('start-booklet')).toBeNull();
      },
    );

    it('muestra el cuadernillo a la espera de asesor con las reglas de plazos', async () => {
      await load(STARTED);

      const card = cards()[0]!;
      expect(byTestId('booklet-status', card)?.querySelector('[data-status]')?.getAttribute('data-status')).toBe(
        'AWAITING_ADVISOR',
      );
      const advisor = byTestId('booklet-advisor', card)!;
      expect(advisor.textContent).toContain('Luis Paz');
      expect(advisor.querySelector('[data-status]')?.getAttribute('data-status')).toBe('REQUESTED');
      expect(byTestId('deadline-rules', card)).not.toBeNull();
      expect(byTestId('booklet-reviewer', card)).toBeNull();
    });

    it('después del primer envío muestra rama, revisor, avance y fechas clave', async () => {
      await load({ ...STARTED, booklets: [SUBMITTED_BOOKLET] });

      const card = cards()[0]!;
      expect(byTestId('booklet-branch', card)?.textContent).toContain('Lobatos');
      expect(byTestId('booklet-reviewer', card)?.textContent).toContain('Rita Paz');
      expect(byTestId('key-dates', card)).not.toBeNull();
      const current = card.querySelector('[aria-current="step"] [data-submission-number]');
      expect(current?.getAttribute('data-submission-number')).toBe('2');
    });

    it('enlaza cada cuadernillo con sus envíos y avisa si hay que actualizar la rama', async () => {
      await load({
        ...STARTED,
        booklets: [
          SUBMITTED_BOOKLET,
          {
            ...READY_BOOKLET,
            id: 6,
            branchUpdatePending: true,
            submissionBlocker: 'BRANCH_UPDATE_PENDING',
          },
        ],
      });

      const [first, second] = cards();
      expect(byTestId('booklet-submissions-link', first)?.getAttribute('href')).toBe(
        '/formacion/cuadernillo/5/envios',
      );
      expect(byTestId('branch-notice', first)).toBeNull();
      expectBranchNotice(second, 'BRANCH_UPDATE_PENDING');
    });

    it('con la rama rechazada y el vínculo terminado solo pide elegir otro asesor', async () => {
      await load({
        ...STARTED,
        booklets: [{ ...NEW_BOOKLET, advisory: TERMINATED_ADVISORY, branchUpdatePending: true }],
      });

      const [card] = cards();
      expect(byTestId('booklet-needs-advisor', card)).not.toBeNull();
      expect(card!.querySelector('a[href="/perfil/historial"]')).toBeNull();
    });

    it('avisa si falta registrar la rama para el primer envío', async () => {
      await load({
        ...STARTED,
        booklets: [
          { ...READY_BOOKLET, leaderCurrentBranch: null, submissionBlocker: 'BRANCH_MISSING' },
          { ...SUBMITTED_BOOKLET, id: 6, leaderCurrentBranch: null },
        ],
      });

      const [first, second] = cards();
      expectBranchNotice(first, 'BRANCH_MISSING');
      expect(byTestId('branch-notice', second)).toBeNull();
    });

    it('muestra dos cuadernillos activos', async () => {
      const second: BookletDto = { ...NEW_BOOKLET, id: 6, levelCode: 'IM III', levelName: 'IM III' };
      await load({
        start: { canStart: false, blockedReason: 'BOOKLET_ACTIVE' },
        booklets: [SUBMITTED_BOOKLET, second],
      });

      expect(cards().map((card) => card.getAttribute('data-booklet-id'))).toEqual(['5', '6']);
    });

    it.each([
      ['5', ['5']],
      ['6', ['6']],
      ['99', []],
      ['abc', []],
      [undefined, []],
    ])('con ?cuadernillo=%s destaca y lleva a la vista solo ese', async (id, expected) => {
      const scrolled: (string | null)[] = [];
      HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
        scrolled.push(this.getAttribute('data-booklet-id'));
      };
      try {
        fixture.componentRef.setInput('cuadernillo', id);
        await load({
          ...STARTED,
          booklets: [{ ...NEW_BOOKLET, id: 6 }, SUBMITTED_BOOKLET],
        });

        const highlighted = cards().filter((card) => card.dataset['highlighted'] === 'true');
        expect(highlighted.map((card) => card.dataset['bookletId'])).toEqual(expected);
        expect(scrolled).toEqual(expected);
      } finally {
        Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
      }
    });

    it('con el tercer envío hecho ofrece iniciar IM III junto al cuadernillo activo', async () => {
      await load({
        start: { canStart: true, levelCode: 'IM III' },
        booklets: [SUBMITTED_BOOKLET],
      });

      expect(cards()).toHaveLength(1);
      expect(byTestId('start-booklet')?.textContent).toContain('IM III');
      await click('start-booklet-action');
      http.expectOne(ADVISORS_URL).flush([LUIS]);
      await settle();
      expect(byTestId('advisor-picker')).not.toBeNull();
    });

    it('permite reintentar cuando falla la carga', async () => {
      await settle();
      http.expectOne(MINE_URL).flush(null, { status: 500, statusText: 'Error' });
      await settle();
      expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('danger');

      await click('booklet-retry');
      http.expectOne(MINE_URL).flush(CAN_START);
      await settle();
      expect(byTestId('state-card')).toBeNull();
      expect(byTestId('empty-state')).not.toBeNull();
    });

    it.each([
      ['urn:dsc:authorization:forbidden', 403],
      ['urn:dsc:training-history:leader-not-found', 404],
    ])('sin dirigente asociado (%s) lo informa y no ofrece reintentar', async (type, status) => {
      await settle();
      http.expectOne(MINE_URL).flush({ type }, { status, statusText: 'Error' });
      await settle();

      expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
      expect(byTestId('booklet-retry')).toBeNull();
    });
  });

  describe('elegir Asesor Personal de Formación', () => {
    it('al abrir la lista muestra todos los elegibles con su grupo scout', async () => {
      await openPicker();
      combobox().dispatchEvent(new Event('focus'));
      await settle();

      expect(options()).toHaveLength(2);
      expect(options()[0]!.textContent).toContain('Luis Paz');
      expect(options()[0]!.textContent).toContain('San Andrés');
    });

    it('busca asesores por nombre', async () => {
      await openPicker();
      combobox().value = 'Rita';
      combobox().dispatchEvent(new Event('input'));
      await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);
      await settle();
      http.expectOne(`${ADVISORS_URL}?search=Rita`).flush([RITA]);
      await settle();

      expect(options().map((option) => option.textContent)).toHaveLength(1);
      expect(options()[0]!.textContent).toContain('Rita Paz');
    });

    it('avisa cuando no hay ningún asesor elegible', async () => {
      await openPicker([]);

      expect(byTestId('no-advisors')).not.toBeNull();
      expect(root.querySelector('[role="combobox"]')).toBeNull();
    });

    it('no envía nada hasta confirmar, y cancelar cierra el diálogo', async () => {
      await chooseLuis();
      expect(dialogOpen()).toBe(true);
      expect(byTestId('advisor-confirm-name')?.textContent).toContain('Luis Paz');

      await click('advisor-confirm-cancel');
      expect(dialogOpen()).toBe(false);
      http.expectNone({ method: 'POST', url: MINE_URL });
    });

    it('al confirmar envía la solicitud, avisa con un toast y muestra el cuadernillo', async () => {
      await chooseLuis();
      await click('advisor-confirm');

      const request = http.expectOne({ method: 'POST', url: MINE_URL });
      expect(request.request.body).toEqual({ advisorPersonId: 7 });
      request.flush(NEW_BOOKLET, { status: 201, statusText: 'Created' });
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http.expectOne({ method: 'GET', url: MINE_URL }).flush(STARTED);
      await settle();
      expect(byTestId('advisor-picker')).toBeNull();
      expect(cards()).toHaveLength(1);
    });

    it('no envía dos solicitudes si se confirma dos veces', async () => {
      await chooseLuis();
      await click('advisor-confirm');
      await click('advisor-confirm');

      http.expectOne({ method: 'POST', url: MINE_URL }).flush(NEW_BOOKLET);
      await settle();
      http.expectOne({ method: 'GET', url: MINE_URL }).flush(STARTED);
    });

    it('si el asesor ya no es elegible muestra el error en el diálogo', async () => {
      await chooseLuis();
      await click('advisor-confirm');
      http
        .expectOne({ method: 'POST', url: MINE_URL })
        .flush({ detail: 'Ya no es elegible.' }, { status: 400, statusText: 'Bad Request' });
      await settle();

      expect(dialogOpen()).toBe(true);
      expect(byTestId('advisor-confirm-error')?.textContent).toContain('Ya no es elegible.');
      expect(toastKinds()).toEqual([]);
    });

    it('si el asesor perdió un nivel requerido deja de ofrecerlo en la lista', async () => {
      await chooseLuis();
      await click('advisor-confirm');
      http
        .expectOne({ method: 'POST', url: MINE_URL })
        .flush(
          { type: 'urn:dsc:advisory:advisor-not-eligible' },
          { status: 400, statusText: 'Bad Request' },
        );
      await settle();

      http.expectOne(ADVISORS_URL).flush([RITA]);
      await settle();
      expect(byTestId('advisor-confirm-error')).not.toBeNull();

      await click('advisor-confirm-cancel');
      combobox().dispatchEvent(new Event('focus'));
      await settle();
      expect(options()).toHaveLength(1);
      expect(options()[0]!.textContent).toContain('Rita Paz');
    });

    it('si ya no puede iniciar avisa y actualiza el estado', async () => {
      await chooseLuis();
      await click('advisor-confirm');
      http
        .expectOne({ method: 'POST', url: MINE_URL })
        .flush({ type: 'urn:dsc:booklet:already-active' }, { status: 409, statusText: 'Conflict' });
      await settle();

      expect(toastKinds()).toEqual(['error']);
      http.expectOne({ method: 'GET', url: MINE_URL }).flush(STARTED);
      await settle();
      expect(byTestId('advisor-picker')).toBeNull();
      expect(cards()).toHaveLength(1);
    });
  });

  describe('terminar vínculo y elegir otro asesor', () => {
    const ACTIVE_BOOKLETS: MyBookletsDto = {
      start: { canStart: false, blockedReason: 'BOOKLET_ACTIVE' },
      booklets: [SUBMITTED_BOOKLET],
    };

    const REJECTED_BOOKLET: BookletDto = {
      ...NEW_BOOKLET,
      status: 'AWAITING_ADVISOR',
      advisory: REJECTED_ADVISORY,
    };

    const TERMINATED_BOOKLET: BookletDto = {
      ...SUBMITTED_BOOKLET,
      status: 'AWAITING_ADVISOR',
      advisory: TERMINATED_ADVISORY,
    };

    it('ofrece terminar vínculo solo cuando está aceptado en un cuadernillo activo', async () => {
      await load(ACTIVE_BOOKLETS);
      expect(byTestId('terminate-advisory-action')).not.toBeNull();
      expect(byTestId('choose-another-advisor-action')).toBeNull();
    });

    it('no ofrece terminar vínculo ni cambiar asesor mientras la solicitud está pendiente o el cuadernillo cerró', async () => {
      await load({
        start: { canStart: false, blockedReason: 'LEVEL_COMPLETED' },
        booklets: [
          NEW_BOOKLET,
          { ...SUBMITTED_BOOKLET, id: 8, status: 'LEVEL_CONFIRMED' },
        ],
      });

      expect(byTestId('terminate-advisory-action')).toBeNull();
      expect(byTestId('choose-another-advisor-action')).toBeNull();
    });

    it('con el tercer envío aprobado y el vínculo terminado permite elegir otro asesor', async () => {
      await load({
        start: { canStart: true, levelCode: 'IM III' },
        booklets: [{ ...TERMINATED_BOOKLET, status: 'THIRD_SUBMISSION_APPROVED' }],
      });

      expect(byTestId('choose-another-advisor-action')).not.toBeNull();
    });

    it('termina el vínculo sin motivo, avisa con un toast y recarga el cuadernillo', async () => {
      await load(ACTIVE_BOOKLETS);
      await click('terminate-advisory-action');

      expect(dialogOpen()).toBe(true);
      await click('reason-dialog-confirm');

      const request = http.expectOne({
        method: 'POST',
        url: `/api/v1/advisories/${SUBMITTED_BOOKLET.advisory!.id}/terminate`,
      });
      expect(request.request.body).toEqual({});
      request.flush(TERMINATED_ADVISORY);
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http.expectOne({ method: 'GET', url: MINE_URL }).flush({
        start: { canStart: false, blockedReason: 'BOOKLET_ACTIVE' },
        booklets: [TERMINATED_BOOKLET],
      });
      await settle();

      expect(dialogOpen()).toBe(false);
      expect(byTestId('choose-another-advisor-action')).not.toBeNull();
    });

    it('termina el vínculo enviando el motivo opcional escrito', async () => {
      await load(ACTIVE_BOOKLETS);
      await click('terminate-advisory-action');

      const textarea = root.querySelector<HTMLTextAreaElement>('dialog textarea')!;
      textarea.value = 'Cambio de grupo';
      textarea.dispatchEvent(new Event('input'));
      await settle();

      await click('reason-dialog-confirm');
      const request = http.expectOne({
        method: 'POST',
        url: `/api/v1/advisories/${SUBMITTED_BOOKLET.advisory!.id}/terminate`,
      });
      expect(request.request.body).toEqual({ reason: 'Cambio de grupo' });
      request.flush(TERMINATED_ADVISORY);
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http.expectOne({ method: 'GET', url: MINE_URL }).flush({
        start: { canStart: false, blockedReason: 'BOOKLET_ACTIVE' },
        booklets: [TERMINATED_BOOKLET],
      });
      await settle();
    });

    it('cancelar el diálogo de término no llama a la API', async () => {
      await load(ACTIVE_BOOKLETS);
      await click('terminate-advisory-action');
      await click('reason-dialog-cancel');

      expect(dialogOpen()).toBe(false);
      http.expectNone({
        method: 'POST',
        url: `/api/v1/advisories/${SUBMITTED_BOOKLET.advisory!.id}/terminate`,
      });
    });

    it('un fallo al terminar se explica en el diálogo, conserva el motivo y se limpia al reabrir', async () => {
      await load(ACTIVE_BOOKLETS);
      await click('terminate-advisory-action');
      const reason = () => root.querySelector<HTMLTextAreaElement>('dialog[open] textarea')!;
      reason().value = 'Cambio de horario';
      reason().dispatchEvent(new Event('input'));
      await settle();
      await click('reason-dialog-confirm');
      http
        .expectOne({
          method: 'POST',
          url: `/api/v1/advisories/${SUBMITTED_BOOKLET.advisory!.id}/terminate`,
        })
        .flush({ detail: 'Servicio no disponible.' }, { status: 500, statusText: 'Error' });
      await settle();

      expect(root.querySelector('dialog[open] [role="alert"]')!.textContent).toContain('Servicio no disponible.');
      expect(reason().value).toBe('Cambio de horario');
      expect(toastKinds()).toEqual([]);

      await click('reason-dialog-cancel');
      await click('terminate-advisory-action');
      expect(reason().value).toBe('');
      expect(root.querySelector('dialog[open] [role="alert"]')).toBeNull();
    });

    it('muestra un toast de error si falla terminar el vínculo y recarga ante conflicto 409', async () => {
      await load(ACTIVE_BOOKLETS);
      await click('terminate-advisory-action');
      await click('reason-dialog-confirm');

      http
        .expectOne({
          method: 'POST',
          url: `/api/v1/advisories/${SUBMITTED_BOOKLET.advisory!.id}/terminate`,
        })
        .flush({ detail: 'El vínculo ya estaba terminado.' }, { status: 409, statusText: 'Conflict' });
      await settle();

      expect(toastKinds()).toEqual(['error']);
      http.expectOne({ method: 'GET', url: MINE_URL }).flush({
        start: { canStart: false, blockedReason: 'BOOKLET_ACTIVE' },
        booklets: [TERMINATED_BOOKLET],
      });
      await settle();
      expect(dialogOpen()).toBe(false);
    });

    it.each([
      ['rechazo', REJECTED_BOOKLET],
      ['cancelación', { ...REJECTED_BOOKLET, advisory: CANCELLED_ADVISORY }],
      ['término', TERMINATED_BOOKLET],
    ])('tras %s permite elegir otro asesor y envía POST /booklets/:id/advisories', async (_caso, booklet) => {
      await load({
        start: { canStart: false, blockedReason: 'BOOKLET_ACTIVE' },
        booklets: [booklet],
      });

      await click('choose-another-advisor-action');
      http.expectOne(ADVISORS_URL).flush([LUIS, RITA]);
      await settle();

      combobox().dispatchEvent(new Event('focus'));
      await settle();
      options()[1]!.click();
      await settle();
      expect(dialogOpen()).toBe(true);
      expect(byTestId('advisor-confirm-name')?.textContent).toContain('Rita Paz');

      await click('advisor-confirm');
      const request = http.expectOne({
        method: 'POST',
        url: `/api/v1/booklets/${booklet.id}/advisories`,
      });
      expect(request.request.body).toEqual({ advisorPersonId: 11 });
      request.flush({ ...REQUESTED_ADVISORY, advisor: { personId: 11, fullName: 'Rita Paz' } }, { status: 201, statusText: 'Created' });
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http.expectOne({ method: 'GET', url: MINE_URL }).flush(STARTED);
      await settle();
      expect(byTestId('advisor-picker')).toBeNull();
    });

    it('si elegir otro asesor recibe 409 muestra toast de error y recarga', async () => {
      await load({
        start: { canStart: false, blockedReason: 'BOOKLET_ACTIVE' },
        booklets: [REJECTED_BOOKLET],
      });

      await click('choose-another-advisor-action');
      http.expectOne(ADVISORS_URL).flush([RITA]);
      await settle();
      combobox().dispatchEvent(new Event('focus'));
      await settle();
      options()[0]!.click();
      await settle();

      await click('advisor-confirm');
      http
        .expectOne({ method: 'POST', url: `/api/v1/booklets/${REJECTED_BOOKLET.id}/advisories` })
        .flush({ detail: 'Ya existe una solicitud pendiente.' }, { status: 409, statusText: 'Conflict' });
      await settle();

      expect(toastKinds()).toEqual(['error']);
      http.expectOne({ method: 'GET', url: MINE_URL }).flush(STARTED);
      await settle();
      expect(byTestId('advisor-picker')).toBeNull();
    });
  });
});
