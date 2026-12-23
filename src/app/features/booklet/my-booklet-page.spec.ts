import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NotificationToastService } from '@core/services/notification-toast.service';

import { NEW_BOOKLET, SUBMITTED_BOOKLET } from './booklet.fixtures';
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

    it('muestra dos cuadernillos activos', async () => {
      const second: BookletDto = { ...NEW_BOOKLET, id: 6, levelCode: 'IM III', levelName: 'IM III' };
      await load({
        start: { canStart: false, blockedReason: 'BOOKLET_ACTIVE' },
        booklets: [SUBMITTED_BOOKLET, second],
      });

      expect(cards().map((card) => card.getAttribute('data-booklet-id'))).toEqual(['5', '6']);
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

    it('sin dirigente asociado lo informa y no ofrece reintentar', async () => {
      await settle();
      http
        .expectOne(MINE_URL)
        .flush({ type: 'urn:dsc:authorization:forbidden' }, { status: 403, statusText: 'Forbidden' });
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
});
