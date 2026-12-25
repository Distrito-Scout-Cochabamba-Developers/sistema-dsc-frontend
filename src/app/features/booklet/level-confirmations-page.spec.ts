import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NotificationToastService } from '@core/services/notification-toast.service';

import { PENDING_LEVEL_CONFIRMATIONS } from './booklet.fixtures';
import type { PendingLevelConfirmationDto } from './booklet.models';
import { LevelConfirmationsPage } from './level-confirmations-page';

const PENDING_URL = '/api/v1/level-confirmations/pending';
const CONFIRM_URL = '/api/v1/level-confirmations';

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

describe('LevelConfirmationsPage', () => {
  let fixture: ComponentFixture<LevelConfirmationsPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeAll(polyfillDialog);

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(LevelConfirmationsPage);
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

  async function load(
    items: readonly PendingLevelConfirmationDto[] = PENDING_LEVEL_CONFIRMATIONS,
  ): Promise<void> {
    await settle();
    http.expectOne({ method: 'GET', url: PENDING_URL }).flush(items);
    await settle();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  function rows(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="data-table-row"]'));
  }

  function decisionRadio(bookletId: number, decision: 'CONFIRM' | 'NOT_YET'): HTMLInputElement {
    return root.querySelector<HTMLInputElement>(
      `input[type="radio"][name="decision-${bookletId}"][value="${decision}"]`,
    )!;
  }

  async function chooseDecision(bookletId: number, decision: 'CONFIRM' | 'NOT_YET'): Promise<void> {
    const radio = decisionRadio(bookletId, decision);
    radio.click();
    radio.dispatchEvent(new Event('change'));
    await settle();
  }

  function buttonOf(testId: string): HTMLButtonElement {
    return byTestId(testId)!.querySelector<HTMLButtonElement>('button')!;
  }

  async function clickButton(testId: string): Promise<void> {
    buttonOf(testId).click();
    await settle();
  }

  function openDialogs(): HTMLDialogElement[] {
    return Array.from(root.querySelectorAll<HTMLDialogElement>('dialog')).filter((d) =>
      d.hasAttribute('open'),
    );
  }

  function toastKinds(): string[] {
    return TestBed.inject(NotificationToastService)
      .toasts()
      .map((toast) => toast.kind);
  }

  it('muestra la carga y luego los cuadernillos pendientes con dirigente, nivel, rama, grupo scout, asesor, fecha y cotejo', async () => {
    await settle();
    expect(byTestId('skeleton')).not.toBeNull();

    http.expectOne({ method: 'GET', url: PENDING_URL }).flush(PENDING_LEVEL_CONFIRMATIONS);
    await settle();

    expect(byTestId('skeleton')).toBeNull();
    expect(rows()).toHaveLength(5);

    const firstRow = rows()[0]!;
    expect(firstRow.textContent).toContain('Ana Rojas');
    expect(firstRow.textContent).toContain('IM I-II');
    expect(firstRow.textContent).toContain('Lobatos');
    expect(firstRow.textContent).toContain('La Salle');
    expect(firstRow.textContent).toContain('Luis Paz');
    expect(firstRow.textContent).toContain('jue 25/11/27');
    expect(
      byTestId('confirmation-module-check', firstRow)?.getAttribute('data-meets-requirement'),
    ).toBe('true');
    const modules = firstRow.querySelectorAll('[data-testid="presented-module"]');
    expect(modules.length).toBeGreaterThan(0);
    expect(firstRow.querySelector('details')?.contains(modules[0]!)).toBe(true);

    const secondRow = rows()[1]!;
    expect(
      byTestId('confirmation-module-check', secondRow)?.getAttribute('data-meets-requirement'),
    ).toBe('false');

    const thirdRow = rows()[2]!;
    expect(
      byTestId('confirmation-module-check', thirdRow)?.getAttribute('data-meets-requirement'),
    ).toBe('unknown');
  });

  it('inicia todas las filas en «Todavía no» y deshabilita el envío mientras no haya ninguna para confirmar', async () => {
    await load();

    for (const item of PENDING_LEVEL_CONFIRMATIONS) {
      expect(decisionRadio(item.bookletId, 'NOT_YET').checked).toBe(true);
      expect(decisionRadio(item.bookletId, 'CONFIRM').checked).toBe(false);
    }
    expect(byTestId('confirmations-selected-count')?.getAttribute('data-count')).toBe('0');
    expect(buttonOf('confirmations-open-dialog').disabled).toBe(true);
  });

  it('confirma 3 de 5 cuadernillos tras resumirlos en el diálogo, muestra toast y recarga los 2 pendientes', async () => {
    await load();

    await chooseDecision(101, 'CONFIRM');
    await chooseDecision(102, 'CONFIRM');
    await chooseDecision(104, 'CONFIRM');

    expect(byTestId('confirmations-selected-count')?.getAttribute('data-count')).toBe('3');
    expect(buttonOf('confirmations-open-dialog').disabled).toBe(false);

    await clickButton('confirmations-open-dialog');
    expect(openDialogs()).toHaveLength(1);

    const dialogItems = Array.from(
      root.querySelectorAll<HTMLElement>('[data-testid="confirm-dialog-item"]'),
    );
    expect(dialogItems.map((el) => el.getAttribute('data-booklet-id'))).toEqual([
      '101',
      '102',
      '104',
    ]);
    expect(dialogItems[0]!.textContent).toContain('Ana Rojas');
    expect(dialogItems[1]!.textContent).toContain('Marco Díaz');
    expect(dialogItems[2]!.textContent).toContain('Diego Castro');
    expect(byTestId('confirm-dialog-pending-count')?.getAttribute('data-count')).toBe('2');

    await clickButton('confirm-dialog-cancel');
    expect(openDialogs()).toHaveLength(0);
    http.expectNone({ method: 'POST', url: CONFIRM_URL });

    await clickButton('confirmations-open-dialog');
    await clickButton('confirm-dialog-submit');

    const postReq = http.expectOne({ method: 'POST', url: CONFIRM_URL });
    expect(postReq.request.body).toEqual({
      decisions: [
        { bookletId: 101, decision: 'CONFIRM' },
        { bookletId: 102, decision: 'CONFIRM' },
        { bookletId: 103, decision: 'NOT_YET' },
        { bookletId: 104, decision: 'CONFIRM' },
        { bookletId: 105, decision: 'NOT_YET' },
      ],
    });
    postReq.flush({
      confirmedBookletIds: [101, 102, 104],
      pendingBookletIds: [103, 105],
    });
    await settle();

    expect(openDialogs()).toHaveLength(0);
    expect(toastKinds()).toEqual(['success']);

    const remaining = PENDING_LEVEL_CONFIRMATIONS.filter((item) =>
      [103, 105].includes(item.bookletId),
    );
    http.expectOne({ method: 'GET', url: PENDING_URL }).flush(remaining);
    await settle();

    expect(rows()).toHaveLength(2);
    expect(decisionRadio(103, 'NOT_YET').checked).toBe(true);
    expect(decisionRadio(105, 'NOT_YET').checked).toBe(true);
    expect(buttonOf('confirmations-open-dialog').disabled).toBe(true);
  });

  it('muestra estado vacío cuando no hay cuadernillos pendientes de confirmación', async () => {
    await load([]);

    expect(rows()).toHaveLength(0);
    expect(byTestId('empty-state')).not.toBeNull();
    expect(byTestId('confirmations-open-dialog')).toBeNull();
  });

  it('evita el doble envío mientras la petición de confirmación está en curso', async () => {
    await load(PENDING_LEVEL_CONFIRMATIONS.slice(0, 2));
    await chooseDecision(101, 'CONFIRM');
    await clickButton('confirmations-open-dialog');

    buttonOf('confirm-dialog-submit').click();
    buttonOf('confirm-dialog-submit').click();
    await settle();

    const requests = http.match({ method: 'POST', url: CONFIRM_URL });
    expect(requests).toHaveLength(1);
    expect(buttonOf('confirm-dialog-submit').disabled).toBe(true);
    expect(buttonOf('confirm-dialog-cancel').disabled).toBe(true);
    expect(root.querySelector('[data-testid="dialog-close"]')).toBeNull();

    requests[0]!.flush({ confirmedBookletIds: [101], pendingBookletIds: [102] });
    await settle();
    http.expectOne({ method: 'GET', url: PENDING_URL }).flush([PENDING_LEVEL_CONFIRMATIONS[1]!]);
    await settle();
  });

  it('ante 409 (alguien ya confirmó) cierra el diálogo, avisa con toast de error y recarga los pendientes', async () => {
    await load(PENDING_LEVEL_CONFIRMATIONS.slice(0, 2));
    await chooseDecision(101, 'CONFIRM');
    await clickButton('confirmations-open-dialog');
    await clickButton('confirm-dialog-submit');

    http.expectOne({ method: 'POST', url: CONFIRM_URL }).flush(
      {
        type: 'urn:dsc:level-confirmation:not-pending',
        detail: 'El cuadernillo ya fue confirmado.',
      },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();

    expect(openDialogs()).toHaveLength(0);
    expect(toastKinds()).toEqual(['error']);

    http.expectOne({ method: 'GET', url: PENDING_URL }).flush([PENDING_LEVEL_CONFIRMATIONS[1]!]);
    await settle();

    expect(rows()).toHaveLength(1);
    expect(decisionRadio(102, 'NOT_YET').checked).toBe(true);
  });

  it('el diálogo aclara qué pasa si el dirigente ya tiene el nivel vigente', async () => {
    await load();
    await chooseDecision(101, 'CONFIRM');
    await clickButton('confirmations-open-dialog');

    expect(byTestId('confirm-dialog-existing-level', openDialogs()[0])).not.toBeNull();
  });

  it.each([
    [400, 'Bad Request'],
    [500, 'Server Error'],
    [0, 'Unknown Error'],
  ])(
    'ante un error recuperable %i lo anuncia en el diálogo, conserva la selección y lo limpia al reintentar o cancelar',
    async (status, statusText) => {
      const failSubmit = async (): Promise<void> => {
        const request = http.expectOne({ method: 'POST', url: CONFIRM_URL });
        if (status === 0) {
          request.error(new ProgressEvent('error'), { status, statusText });
        } else {
          request.flush(null, { status, statusText });
        }
        await settle();
      };
      await load(PENDING_LEVEL_CONFIRMATIONS.slice(0, 2));
      await chooseDecision(101, 'CONFIRM');
      await clickButton('confirmations-open-dialog');
      await clickButton('confirm-dialog-submit');
      await failSubmit();

      expect(openDialogs()).toHaveLength(1);
      const alert = openDialogs()[0]!.querySelector('[role="alert"]');
      expect(alert?.textContent?.trim()).toBeTruthy();
      expect(toastKinds()).toEqual([]);
      expect(buttonOf('confirm-dialog-submit').disabled).toBe(false);
      expect(decisionRadio(101, 'CONFIRM').checked).toBe(true);

      await clickButton('confirm-dialog-submit');
      expect(root.querySelector('[role="alert"]')).toBeNull();
      await failSubmit();
      expect(root.querySelector('[role="alert"]')).not.toBeNull();

      await clickButton('confirm-dialog-cancel');
      expect(root.querySelector('[role="alert"]')).toBeNull();
      expect(decisionRadio(101, 'CONFIRM').checked).toBe(true);
    },
  );

  it('muestra error reintentable ante 500 al cargar y error informativo sin reintento ante 403', async () => {
    await settle();
    http.expectOne(PENDING_URL).flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('danger');
    await clickButton('confirmations-retry');
    http
      .expectOne(PENDING_URL)
      .flush({ type: 'urn:dsc:authorization:forbidden' }, { status: 403, statusText: 'Forbidden' });
    await settle();

    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    expect(byTestId('confirmations-retry')).toBeNull();
  });
});
