import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { AuthRoleCode } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';

import { Landing } from './landing';

const SESSIONS = '/api/v1/calendar/sessions';
const BOOKLETS = '/api/v1/me/booklets';
const HISTORY = '/api/v1/me/training-history';
const ADVISORIES = '/api/v1/me/advisories';
const ASSIGNMENTS = '/api/v1/me/review-assignments';
const CONFIRMATIONS = '/api/v1/level-confirmations/pending';
const TRACKING = '/api/v1/booklets/tracking';

const BLOCKED = { start: { canStart: false }, booklets: [] };
const EMPTY_HISTORY = { leader: { fullName: 'Ana Rojas' }, levels: [], modules: [] };

function session(id: number, day: number, extra: object = {}) {
  return {
    id,
    moduleCode: `${id}`,
    moduleName: `Módulo ${id}`,
    startsAt: `2099-11-${day}T08:30:00-04:00`,
    endsAt: `2099-11-${day}T12:30:00-04:00`,
    location: null,
    status: 'OPEN',
    remainingSeats: null,
    enrolledCount: 0,
    isEnrolled: false,
    isEnrollmentOpen: true,
    ...extra,
  };
}

describe('Landing', () => {
  let fixture: ComponentFixture<Landing>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    displayName = 'Ana María Rojas';
  });

  afterEach(() => http.verify());

  /** Nombre que envía la API; vacío en un backend anterior. */
  let displayName = '';

  function signIn(...roles: AuthRoleCode[]): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'ana',
      email: 'ana@example.test',
      roles,
      displayName,
    });
  }

  function render(): void {
    fixture = TestBed.createComponent(Landing);
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;
  }

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Responde todas las peticiones pendientes; un número responde con ese estado HTTP. */
  async function respond(overrides: Readonly<Record<string, unknown>> = {}): Promise<void> {
    const bodies: Readonly<Record<string, unknown>> = {
      [SESSIONS]: [],
      [BOOKLETS]: BLOCKED,
      [HISTORY]: EMPTY_HISTORY,
      [ADVISORIES]: [],
      [ASSIGNMENTS]: [],
      [CONFIRMATIONS]: [],
      [TRACKING]: { items: [] },
      ...overrides,
    };
    for (const request of http.match(() => true)) {
      if (request.cancelled) continue;
      const body = bodies[request.request.url];
      if (typeof body === 'number') {
        request.flush(null, { status: body, statusText: 'Error' });
      } else {
        request.flush(body as object);
      }
    }
    await settle();
  }

  const byTestId = (id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  const all = (id: string) => [...root.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`)];
  const calendarLinks = () => root.querySelectorAll('a[href="/calendario"]');
  const stepId = () => byTestId('home-step')?.getAttribute('data-step');
  const sessionIds = () =>
    all('upcoming-module').map((item) => item.getAttribute('data-session-id'));
  const row = (id: number) => root.querySelector<HTMLElement>(`[data-session-id="${id}"]`)!;
  const rowState = (id: number) => row(id).getAttribute('data-state');
  const inRow = (id: number, testId: string) => [
    ...row(id).querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`),
  ];
  const enrollButton = (id: number) => row(id).querySelector<HTMLButtonElement>('button');
  const lineCodes = (id: number) =>
    inRow(id, 'module-line-code').map((line) => line.textContent?.trim());
  const cancelButton = (id: number) =>
    row(id).querySelector<HTMLButtonElement>('[data-testid="upcoming-module-cancel"] button');
  const cancelDialog = () =>
    byTestId('cancel-enrollment-confirm')!.closest<HTMLDialogElement>('dialog')!;
  const cancellationUrl = (id: number) => `${SESSIONS}/${id}/enrollments/me`;
  const enrollmentUrl = (id: number) => `${SESSIONS}/${id}/enrollments`;
  const pagerButton = (which: 'previous' | 'next') =>
    byTestId(`home-pager-${which}`)!.querySelector('button')!;
  const pagerNumbers = () =>
    byTestId('home-pager-range')!
      .querySelector('[aria-hidden="true"]')!
      .textContent!.match(/\d+/g)!
      .map(Number);
  async function turnPage(which: 'previous' | 'next'): Promise<void> {
    pagerButton(which).focus();
    pagerButton(which).click();
    await settle();
  }
  const toasts = () => TestBed.inject(NotificationToastService).toasts();

  describe('sin sesión', () => {
    it('muestra solo la programación más cercana, el acceso y un solo enlace al calendario', async () => {
      render();
      await respond({
        [SESSIONS]: [
          session(1, 28),
          session(2, 25),
          session(3, 26),
          session(4, 27),
          session(5, 24, { status: 'CANCELLED' }),
          session(6, 24, {
            startsAt: '2020-01-01T08:30:00-04:00',
            endsAt: '2020-01-01T12:30:00-04:00',
          }),
          session(7, 29, { startsAt: '2020-01-01T08:30:00-04:00' }),
        ],
      });

      expect(byTestId('public-home')).not.toBeNull();
      // La 7 ya empezó pero su última sesión sigue pendiente.
      expect(sessionIds()).toEqual(['7']);
      expect(calendarLinks()).toHaveLength(1);
      expect(root.querySelector('a[href="/auth/login"]')).not.toBeNull();
    });

    it('prefiere la primera que admite inscripción', async () => {
      render();
      await respond({
        [SESSIONS]: [session(1, 25, { isEnrollmentOpen: false }), session(2, 26)],
      });

      expect(sessionIds()).toEqual(['2']);
    });

    it('informa línea, nivel, fecha e inscritos sin ofrecer la inscripción', async () => {
      render();
      await respond({
        [SESSIONS]: [
          session(1, 25, {
            lines: [
              { code: 'PJ', name: 'Programa de Jóvenes' },
              { code: 'AE', name: 'Adultos en el Escultismo' },
            ],
            mandatoryLevels: [{ code: 'IM_III', name: 'Insignia de Madera III' }],
            enrolledCount: 3,
          }),
        ],
      });

      expect(root.querySelectorAll('[data-testid="upcoming-module"] button')).toHaveLength(0);
      expect(lineCodes(1)).toEqual(['PJ', 'AE']);
      expect(inRow(1, 'module-requirement')[0]?.textContent).toContain(
        'Insignia de Madera III',
      );
      expect(inRow(1, 'module-date')[0]?.textContent).toContain('25/11/99');
      expect(inRow(1, 'module-occupancy')[0]?.textContent).toContain('3');
      expect(rowState(1)).toBe('open');
    });

    it('ofrece un acceso directo a Especialidades', async () => {
      render();
      await respond();

      expect(byTestId('home-specialties')?.getAttribute('href')).toBe('/especialidades');
    });

    it('conserva la portada si el calendario falla', async () => {
      render();
      await respond({ [SESSIONS]: 500 });

      expect(byTestId('public-home')).not.toBeNull();
      expect(calendarLinks()).toHaveLength(1);
    });
  });

  describe('con sesión', () => {
    it('reemplaza la portada pública, saluda por el nombre y deja un solo enlace al calendario', async () => {
      signIn();
      render();
      await respond();

      expect(byTestId('public-home')).toBeNull();
      expect(byTestId('home-greeting')?.textContent).toContain('Ana María Rojas');
      expect(calendarLinks()).toHaveLength(1);
      expect(stepId()).toBe('up-to-date');
      expect(byTestId('home-step-action')).toBeNull();
    });

    it('sin el nombre en la sesión usa el del historial, y nunca el usuario', async () => {
      displayName = '';
      signIn();
      render();
      const greeting = () => byTestId('home-greeting')!.textContent;
      expect(greeting()).not.toContain('ana');

      await respond();
      expect(greeting()).toContain('Ana Rojas');
    });

    it('ofrece un acceso directo a Especialidades después de lo que sigue', async () => {
      signIn();
      render();
      await respond();

      const [link, ...others] = all('home-specialties');
      expect(others).toHaveLength(0);
      expect(link?.getAttribute('href')).toBe('/especialidades');
      expect(
        byTestId('home-step')!.compareDocumentPosition(link!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('cuenta una sola vez un módulo aprobado varias veces', async () => {
      signIn();
      render();
      await respond({
        [HISTORY]: {
          ...EMPTY_HISTORY,
          modules: [
            { moduleId: 1, approved: true, presentableToday: true },
            { moduleId: 1, approved: true, presentableToday: true },
            { moduleId: 2, approved: true, presentableToday: false },
            { moduleId: 3, approved: false, presentableToday: false },
          ],
        },
      });

      const values = [...byTestId('home-training')!.querySelectorAll('dd')].map((item) =>
        item.textContent?.trim(),
      );
      expect(values.slice(1)).toEqual(['2', '1']);
    });

    describe('páginas de los próximos módulos', () => {
      const days = (...ids: number[]) => ids.map((id) => session(id, 10 + id));

      async function renderWith(...sessions: object[]): Promise<void> {
        signIn();
        render();
        await respond({ [SESSIONS]: sessions });
      }

      it('ordena todas por fecha, sin adelantar las inscritas ni omitir las cerradas o llenas', async () => {
        await renderWith(
          session(8, 20, { isEnrolled: true }),
          session(5, 14),
          session(7, 15, { isEnrolled: true }),
          session(2, 11, { isEnrollmentOpen: false }),
          session(3, 15),
          session(4, 13, { status: 'FULL', isEnrollmentOpen: false }),
          session(9, 12, { status: 'CANCELLED' }),
          session(1, 21),
        );

        const pages = [sessionIds()];
        while (!pagerButton('next').disabled) {
          await turnPage('next');
          pages.push(sessionIds());
        }
        expect(pages).toEqual([['2', '4', '5'], ['3', '7', '8'], ['1']]);
      });

      it('recorre las páginas, con la última incompleta y los extremos deshabilitados', async () => {
        await renderWith(...days(1, 2, 3, 4, 5, 6, 7, 8));

        expect(sessionIds()).toEqual(['1', '2', '3']);
        expect(pagerNumbers()).toEqual([1, 3, 8]);
        expect(pagerButton('previous').disabled).toBe(true);
        expect(pagerButton('next').disabled).toBe(false);
        const range = byTestId('home-pager-range');
        expect(range?.getAttribute('role')).toBe('status');

        await turnPage('next');
        expect(sessionIds()).toEqual(['4', '5', '6']);
        expect(pagerNumbers()).toEqual([4, 6, 8]);
        expect(pagerButton('previous').disabled).toBe(false);
        expect(document.activeElement).toBe(pagerButton('next'));

        await turnPage('next');
        expect(sessionIds()).toEqual(['7', '8']);
        expect(pagerNumbers()).toEqual([7, 8, 8]);
        expect(pagerButton('next').disabled).toBe(true);
        expect(document.activeElement).toBe(range);

        await turnPage('previous');
        expect(document.activeElement).toBe(pagerButton('previous'));
        await turnPage('previous');
        expect(sessionIds()).toEqual(['1', '2', '3']);
        expect(document.activeElement).toBe(range);
        expect(byTestId('home-pager-range')).toBe(range);
      });

      it.each([1, 3])('con %i no muestra el paginador', async (count) => {
        await renderWith(...days(1, 2, 3).slice(0, count));

        expect(sessionIds()).toHaveLength(count);
        expect(byTestId('home-pager')).toBeNull();
        expect(byTestId('home-calendar-link')).not.toBeNull();
      });

      it('inscribirse y cancelar en la segunda página no cambia la página ni mueve la fila', async () => {
        await renderWith(...days(1, 2, 3, 4, 5, 6, 7));
        await turnPage('next');

        enrollButton(5)!.click();
        http.expectOne({ method: 'POST', url: enrollmentUrl(5) }).flush({
          enrollmentId: 5,
          session: session(5, 15, { isEnrolled: true, canCancelEnrollment: true }),
        });
        await settle();
        expect(sessionIds()).toEqual(['4', '5', '6']);
        expect(rowState(5)).toBe('enrolled');
        expect(document.activeElement).toBe(row(5));

        cancelButton(5)!.click();
        fixture.detectChanges();
        byTestId('cancel-enrollment-confirm')!.querySelector('button')!.click();
        http.expectOne({ method: 'DELETE', url: cancellationUrl(5) }).flush(session(5, 15));
        await settle();
        expect(sessionIds()).toEqual(['4', '5', '6']);
        expect(rowState(5)).toBe('open');
        expect(document.activeElement).toBe(row(5));
      });

      it('una inscripción en curso sigue así al cambiar de página y volver', async () => {
        await renderWith(...days(1, 2, 3, 4));

        enrollButton(2)!.click();
        const request = http.expectOne(enrollmentUrl(2));
        await turnPage('next');
        await turnPage('previous');
        expect(enrollButton(2)!.disabled).toBe(true);

        await turnPage('next');
        request.flush({ enrollmentId: 5, session: session(2, 12, { isEnrolled: true }) });
        await settle();
        expect(sessionIds()).toEqual(['4']);
        await turnPage('previous');
        expect(rowState(2)).toBe('enrolled');
      });

      it.each([
        { left: [1, 2, 3, 4, 5], shown: ['4', '5'], pager: true },
        { left: [1, 2], shown: ['1', '2'], pager: false },
      ])(
        'si al recargar quedan $left.length, muestra la última página que existe',
        async ({ left, shown, pager }) => {
          await renderWith(...days(1, 2, 3, 4, 5, 6, 7));
          await turnPage('next');
          await turnPage('next');
          expect(sessionIds()).toEqual(['7']);

          enrollButton(7)!.click();
          http
            .expectOne(enrollmentUrl(7))
            .flush({ detail: 'Motivo' }, { status: 409, statusText: 'Conflict' });
          // La recarga queda pendiente: `whenStable` no terminaría.
          fixture.detectChanges();
          await respond({ [SESSIONS]: days(...left) });

          expect(sessionIds()).toEqual(shown);
          expect(byTestId('home-pager') !== null).toBe(pager);
        },
      );
    });

    it('inscribe en un clic y actualiza la fila sin moverla ni perder el foco', async () => {
      signIn();
      render();
      await respond({ [SESSIONS]: [session(1, 25), session(2, 26), session(3, 27)] });

      expect(enrollButton(2)!.getAttribute('aria-label')).toContain('Módulo 2');
      expect(enrollButton(2)!.getAttribute('aria-label')).toContain('26/11/99');
      enrollButton(2)!.click();
      fixture.detectChanges();

      expect(enrollButton(2)!.disabled).toBe(true);
      expect(enrollButton(1)!.disabled).toBe(false);
      const request = http.expectOne({ method: 'POST', url: enrollmentUrl(2) });
      request.flush({ enrollmentId: 5, session: session(2, 26, { isEnrolled: true }) });
      await settle();

      expect(sessionIds()).toEqual(['1', '2', '3']);
      expect(rowState(2)).toBe('enrolled');
      expect(enrollButton(2)).toBeNull();
      expect(document.activeElement).toBe(row(2));
      expect(toasts()).toHaveLength(1);
      expect(toasts()[0]).toMatchObject({ kind: 'success' });
      expect(toasts()[0]?.message).toContain('Módulo 2');
      expect(toasts()[0]?.message).toContain('26/11/99');
    });

    it('un doble clic envía una sola inscripción y otra fila puede inscribirse a la vez', async () => {
      signIn();
      render();
      await respond({ [SESSIONS]: [session(1, 25), session(2, 26)] });

      enrollButton(1)!.click();
      enrollButton(1)!.click();
      enrollButton(2)!.click();
      fixture.detectChanges();

      const first = http.expectOne(enrollmentUrl(1));
      const second = http.expectOne(enrollmentUrl(2));
      second.flush({ enrollmentId: 6, session: session(2, 26, { isEnrolled: true }) });
      await settle();
      expect(enrollButton(1)!.disabled).toBe(true);
      expect(rowState(2)).toBe('enrolled');

      first.flush({ enrollmentId: 7, session: session(1, 25, { isEnrolled: true }) });
      await settle();
      expect(rowState(1)).toBe('enrolled');
    });

    it('un 409 informa el motivo y vuelve a pedir las programaciones', async () => {
      signIn();
      render();
      await respond({ [SESSIONS]: [session(1, 25), session(2, 26)] });

      enrollButton(2)!.click();
      http
        .expectOne(enrollmentUrl(2))
        .flush({ detail: 'Motivo del servidor' }, { status: 409, statusText: 'Conflict' });
      // La recarga queda pendiente: `whenStable` no terminaría.
      fixture.detectChanges();
      await respond({
        [SESSIONS]: [
          session(1, 25),
          session(2, 26, { status: 'FULL', remainingSeats: 0, isEnrollmentOpen: false }),
        ],
      });

      expect(toasts()[0]).toMatchObject({ kind: 'error', message: 'Motivo del servidor' });
      expect(sessionIds()).toEqual(['1', '2']);
      expect(rowState(2)).toBe('full');
      expect(enrollButton(2)).toBeNull();
    });

    it('un rechazo sin conflicto deja el botón listo, sin volver a pedir las programaciones', async () => {
      signIn();
      render();
      await respond({ [SESSIONS]: [session(1, 25)] });

      enrollButton(1)!.click();
      http.expectOne(enrollmentUrl(1)).flush(null, { status: 400, statusText: 'Error' });
      await settle();

      http.expectNone(SESSIONS);
      expect(toasts()[0]?.kind).toBe('error');
      expect(enrollButton(1)!.disabled).toBe(false);
    });

    describe('cancelar la inscripción', () => {
      const enrolled = { isEnrolled: true, canCancelEnrollment: true };

      function openDialog(id: number): void {
        cancelButton(id)!.focus();
        cancelButton(id)!.click();
        fixture.detectChanges();
      }

      function decide(choice: 'confirm' | 'keep'): void {
        byTestId(`cancel-enrollment-${choice}`)!.querySelector('button')!.click();
        fixture.detectChanges();
      }

      async function renderWith(...sessions: object[]): Promise<void> {
        signIn();
        render();
        await respond({ [SESSIONS]: sessions });
      }

      it('pide confirmación, envía una sola petición y conserva el lugar de la fila', async () => {
        await renderWith(
          session(1, 20),
          session(7, 21, enrolled),
          session(8, 22, enrolled),
        );
        expect(sessionIds()).toEqual(['1', '7', '8']);
        expect(cancelButton(7)!.getAttribute('aria-label')).toContain('Módulo 7');
        expect(cancelButton(7)!.getAttribute('aria-label')).toContain('21/11/99');

        openDialog(7);
        http.expectNone(cancellationUrl(7));
        expect(cancelDialog().open).toBe(true);
        expect(cancelDialog().textContent).toContain('Módulo 7');
        expect(cancelDialog().textContent).toContain('21/11/99');

        decide('confirm');
        decide('confirm');
        http
          .expectOne({ method: 'DELETE', url: cancellationUrl(7) })
          .flush(session(7, 21, { canCancelEnrollment: false }));
        await settle();

        expect(cancelDialog().open).toBe(false);
        expect(sessionIds()).toEqual(['1', '7', '8']);
        expect(rowState(7)).toBe('open');
        expect(cancelButton(7)).toBeNull();
        expect(document.activeElement).toBe(row(7));
        expect(toasts()).toHaveLength(1);
        expect(toasts()[0]).toMatchObject({ kind: 'success' });
        expect(toasts()[0]?.message).toContain('Módulo 7');

        enrollButton(7)!.click();
        http
          .expectOne({ method: 'POST', url: enrollmentUrl(7) })
          .flush({ enrollmentId: 8, session: session(7, 21, enrolled) });
        await settle();
        expect(sessionIds()).toEqual(['1', '7', '8']);
        expect(cancelButton(7)).not.toBeNull();
      });

      it('deshace una inscripción recién hecha sin mover la fila y permite repetirla', async () => {
        await renderWith(session(1, 25), session(2, 26), session(3, 27));

        for (let round = 0; round < 2; round++) {
          enrollButton(2)!.click();
          http
            .expectOne({ method: 'POST', url: enrollmentUrl(2) })
            .flush({ enrollmentId: 5, session: session(2, 26, enrolled) });
          await settle();
          expect(rowState(2)).toBe('enrolled');

          openDialog(2);
          decide('confirm');
          http.expectOne({ method: 'DELETE', url: cancellationUrl(2) }).flush(session(2, 26));
          await settle();
          expect(sessionIds()).toEqual(['1', '2', '3']);
          expect(rowState(2)).toBe('open');
          expect(enrollButton(2)!.disabled).toBe(false);
        }
      });

      it('conservar la inscripción no envía nada y devuelve el foco a la acción', async () => {
        await renderWith(session(1, 25, enrolled));

        openDialog(1);
        decide('keep');
        await settle();

        http.expectNone(cancellationUrl(1));
        expect(cancelDialog().open).toBe(false);
        expect(rowState(1)).toBe('enrolled');
        expect(document.activeElement).toBe(cancelButton(1));
      });

      it('sin permiso para cancelar no ofrece la acción', async () => {
        await renderWith(
          session(1, 25, { isEnrolled: true }),
          session(2, 26, { isEnrolled: true, canCancelEnrollment: false }),
          session(3, 27),
        );

        expect([1, 2, 3].map(cancelButton)).toEqual([null, null, null]);
      });

      it.each([
        { status: 409, reloaded: { isEnrolled: true }, state: 'enrolled' },
        { status: 404, reloaded: {}, state: 'open' },
      ])(
        'un $status informa el motivo y vuelve a pedir las programaciones',
        async ({ status, reloaded, state }) => {
          await renderWith(session(1, 25), session(2, 26, enrolled));

          openDialog(2);
          decide('confirm');
          http
            .expectOne(cancellationUrl(2))
            .flush({ detail: 'Motivo del servidor' }, { status, statusText: 'Error' });
          // La recarga queda pendiente: `whenStable` no terminaría.
          fixture.detectChanges();
          expect(cancelDialog().open).toBe(false);
          await respond({ [SESSIONS]: [session(1, 25), session(2, 26, reloaded)] });

          expect(toasts()[0]).toMatchObject({ kind: 'error', message: 'Motivo del servidor' });
          expect(sessionIds()).toEqual(['1', '2']);
          expect(rowState(2)).toBe(state);
          expect(cancelButton(2)).toBeNull();
          expect(document.activeElement).toBe(row(2));
        },
      );

      it('un rechazo sin conflicto cierra el diálogo y deja la acción lista para reintentar', async () => {
        await renderWith(session(1, 25, enrolled));

        openDialog(1);
        decide('confirm');
        http.expectOne(cancellationUrl(1)).flush(null, { status: 400, statusText: 'Error' });
        await settle();

        http.expectNone(SESSIONS);
        expect(toasts()[0]?.kind).toBe('error');
        expect(cancelDialog().open).toBe(false);
        expect(cancelButton(1)!.disabled).toBe(false);
        expect(document.activeElement).toBe(cancelButton(1));
      });

      it('salir de la portada no interrumpe la cancelación', async () => {
        await renderWith(session(1, 25, enrolled));

        openDialog(1);
        decide('confirm');
        const request = http.expectOne(cancellationUrl(1));
        fixture.destroy();

        expect(request.cancelled).toBe(false);
        request.flush(session(1, 25));
        expect(toasts()[0]).toMatchObject({ kind: 'success' });
      });
    });

    describe('conflictos y lecturas desordenadas', () => {
      const conflict = { status: 409, statusText: 'Conflict' };
      const FULL = { status: 'FULL', remainingSeats: 0, isEnrollmentOpen: false };

      async function renderWith(...sessions: object[]): Promise<void> {
        signIn();
        render();
        await respond({ [SESSIONS]: sessions });
      }

      it('una inscripción confirmada descarta la lectura pedida por un conflicto anterior', async () => {
        await renderWith(session(1, 25), session(2, 26));
        enrollButton(1)!.click();
        enrollButton(1)!.click();
        enrollButton(2)!.click();
        const first = http.expectOne(enrollmentUrl(1));
        const second = http.expectOne(enrollmentUrl(2));

        first.flush({ detail: 'Motivo' }, conflict);
        const stale = http.expectOne(SESSIONS);
        second.flush({ enrollmentId: 1, session: session(2, 26, { isEnrolled: true }) });
        fixture.detectChanges();
        expect(stale.cancelled).toBe(true);
        expect(rowState(2)).toBe('enrolled');

        await respond({ [SESSIONS]: [session(1, 25, FULL), session(2, 26, { isEnrolled: true })] });
        expect([1, 2].map(rowState)).toEqual(['full', 'enrolled']);
      });

      it('un conflicto posterior a una inscripción confirmada conserva ambas', async () => {
        await renderWith(session(1, 25), session(2, 26));
        enrollButton(1)!.click();
        enrollButton(2)!.click();
        const first = http.expectOne(enrollmentUrl(1));

        http
          .expectOne(enrollmentUrl(2))
          .flush({ enrollmentId: 1, session: session(2, 26, { isEnrolled: true }) });
        http.expectNone(SESSIONS);
        first.flush({ detail: 'Motivo' }, conflict);
        fixture.detectChanges();
        expect([1, 2].map(rowState)).toEqual(['open', 'enrolled']);

        await respond({ [SESSIONS]: [session(1, 25, FULL), session(2, 26, { isEnrolled: true })] });
        expect([1, 2].map(rowState)).toEqual(['full', 'enrolled']);
      });

      it('dos conflictos seguidos verifican ambos con la última lectura', async () => {
        await renderWith(session(1, 25), session(2, 26));
        enrollButton(1)!.click();
        enrollButton(2)!.click();
        const requests = [1, 2].map((id) => http.expectOne(enrollmentUrl(id)));

        requests[0]!.flush(null, conflict);
        const stale = http.expectOne(SESSIONS);
        requests[1]!.flush(null, conflict);
        expect(stale.cancelled).toBe(true);

        await respond({ [SESSIONS]: [session(1, 25), session(2, 26, FULL)] });
        expect([1, 2].map(rowState)).toEqual(['open', 'full']);
        expect(enrollButton(1)!.disabled).toBe(false);
      });

      it('no permite repetir la acción hasta tener datos vigentes', async () => {
        await renderWith(session(1, 25), session(2, 26));
        enrollButton(1)!.click();
        http.expectOne(enrollmentUrl(1)).flush(null, conflict);
        fixture.detectChanges();

        expect(rowState(1)).toBe('open');
        expect(enrollButton(1)!.disabled).toBe(true);
        expect(enrollButton(2)!.disabled).toBe(false);

        await respond({ [SESSIONS]: 500 });
        expect(sessionIds()).toEqual(['1', '2']);
        expect(byTestId('home-sessions-error')).toBeNull();
        expect(byTestId('outdated-notice')).not.toBeNull();
        expect(enrollButton(1)!.disabled).toBe(true);

        byTestId('outdated-retry')!.querySelector('button')!.click();
        await respond({ [SESSIONS]: [session(1, 25), session(2, 26)] });
        expect(byTestId('outdated-notice')).toBeNull();
        expect(enrollButton(1)!.disabled).toBe(false);
      });

      it('si la programación desaparece lleva el foco al título de la lista', async () => {
        await renderWith(session(1, 25), session(2, 26));
        enrollButton(1)!.click();
        http.expectOne(enrollmentUrl(1)).flush(null, conflict);
        fixture.detectChanges();
        // El foco solo funciona dentro del documento.
        document.body.append(root);
        await respond({ [SESSIONS]: [session(2, 26)] });

        expect(sessionIds()).toEqual(['2']);
        expect(document.activeElement).toBe(byTestId('home-modules-title'));
      });

      it.each([
        { status: 404, kept: true },
        { status: 401, kept: false },
        { status: 403, kept: false },
      ])(
        'si la lectura falla con $status, conserva la lista: $kept',
        async ({ status, kept }) => {
          await renderWith(session(1, 25), session(2, 26));
          enrollButton(1)!.click();
          http.expectOne(enrollmentUrl(1)).flush({ detail: 'Motivo' }, conflict);
          fixture.detectChanges();
          document.body.append(root);
          await respond({ [SESSIONS]: status });

          expect(sessionIds()).toEqual(kept ? ['1', '2'] : []);
          expect(byTestId('outdated-notice') !== null).toBe(kept);
          expect(byTestId('home-sessions-error') !== null).toBe(!kept);
          if (!kept) {
            expect(document.activeElement).toBe(byTestId('home-modules-title'));
          }
          expect(toasts()).toMatchObject([{ message: 'Motivo' }]);
        },
      );

      it('si pierde el acceso con la cancelación abierta, la cierra sin otro aviso', async () => {
        await renderWith(
          session(1, 25),
          session(2, 26, { isEnrolled: true, canCancelEnrollment: true }),
        );
        enrollButton(1)!.click();
        const request = http.expectOne(enrollmentUrl(1));
        cancelButton(2)!.click();
        fixture.detectChanges();
        request.flush({ detail: 'Motivo' }, conflict);
        fixture.detectChanges();
        document.body.append(root);
        await respond({ [SESSIONS]: 401 });

        expect(cancelDialog().open).toBe(false);
        expect(document.activeElement).toBe(byTestId('home-modules-title'));
        expect(toasts()).toMatchObject([{ message: 'Motivo' }]);
      });
    });

    describe('escrituras sin respuesta', () => {
      const ENROLLED = { isEnrolled: true, canCancelEnrollment: true };
      const actions = [
        { action: 'enroll', before: {}, saved: ENROLLED, savedState: 'enrolled', state: 'open' },
        { action: 'cancel', before: ENROLLED, saved: {}, savedState: 'open', state: 'enrolled' },
      ] as const;
      type Action = (typeof actions)[number]['action'];

      const actionButton = (action: Action) =>
        action === 'enroll' ? enrollButton(1)! : cancelButton(1)!;

      /** Pide la acción y pierde la respuesta; la lectura siguiente queda pendiente. */
      async function lose(action: Action, before: object, status: number): Promise<void> {
        signIn();
        render();
        document.body.append(root);
        await respond({ [SESSIONS]: [session(1, 25, before), session(2, 26)] });
        actionButton(action).focus();
        actionButton(action).click();
        fixture.detectChanges();
        if (action === 'cancel') {
          byTestId('cancel-enrollment-confirm')!.querySelector('button')!.click();
        }
        const request = http.expectOne(
          action === 'enroll' ? enrollmentUrl(1) : cancellationUrl(1),
        );
        if (status === 0) {
          request.error(new ProgressEvent('error'));
        } else {
          request.flush({ detail: 'Motivo del servidor' }, { status, statusText: 'Error' });
        }
        fixture.detectChanges();
      }

      afterEach(() => root.remove());

      it.each(actions.flatMap((item) => [0, 500].map((status) => ({ ...item, status }))))(
        '$action con $status: si se guardó, lo refleja sin repetirlo',
        async ({ action, before, saved, savedState, status }) => {
          await lose(action, before, status);
          expect(actionButton(action).disabled).toBe(true);
          expect(toasts()).toHaveLength(1);
          expect(toasts()[0]!.message).not.toContain('Motivo del servidor');

          await respond({ [SESSIONS]: [session(1, 25, saved), session(2, 26)] });
          expect(rowState(1)).toBe(savedState);
          expect(toasts().at(-1)).toMatchObject({ kind: 'success' });
          expect(cancelDialog().open).toBe(false);
          expect(document.activeElement).toBe(row(1));
        },
      );

      it.each(actions)(
        '$action: si no se guardó, permite repetirlo',
        async ({ action, before, state }) => {
          await lose(action, before, 500);
          await respond({ [SESSIONS]: [session(1, 25, before), session(2, 26)] });

          expect(rowState(1)).toBe(state);
          expect(actionButton(action).disabled).toBe(false);
          expect(toasts().map(({ kind }) => kind)).not.toContain('success');
        },
      );

      it.each(actions)(
        '$action: si la lectura también falla, conserva los datos y permite reintentarla',
        async ({ action, before, saved, state, savedState }) => {
          await lose(action, before, 0);
          await respond({ [SESSIONS]: 503 });

          expect(rowState(1)).toBe(state);
          expect(actionButton(action).disabled).toBe(true);
          expect(byTestId('outdated-notice')).not.toBeNull();
          expect(toasts()).toHaveLength(1);

          byTestId('outdated-retry')!.querySelector('button')!.click();
          await respond({ [SESSIONS]: [session(1, 25, saved), session(2, 26)] });
          expect(rowState(1)).toBe(savedState);
          expect(byTestId('outdated-notice')).toBeNull();
          expect(toasts().at(-1)).toMatchObject({ kind: 'success' });
        },
      );

      it('una lectura comunica el resultado de cada escritura sin respuesta', async () => {
        signIn();
        render();
        await respond({ [SESSIONS]: [session(1, 25), session(2, 26)] });
        enrollButton(1)!.click();
        enrollButton(2)!.click();
        for (const id of [1, 2]) {
          http.expectOne(enrollmentUrl(id)).error(new ProgressEvent('error'));
        }
        await respond({ [SESSIONS]: [session(1, 25, ENROLLED), session(2, 26, ENROLLED)] });

        const confirmed = toasts().filter(({ kind }) => kind === 'success');
        expect(confirmed).toHaveLength(2);
        expect(confirmed[0]!.message).toContain('Módulo 1');
        expect(confirmed[1]!.message).toContain('Módulo 2');
      });
    });

    describe('cambio de cuenta', () => {
      async function renderWith(...sessions: object[]): Promise<void> {
        signIn();
        render();
        await respond({ [SESSIONS]: sessions });
      }

      it('cierra la cancelación abierta y no la recupera con la lista siguiente', async () => {
        const enrolled = session(1, 25, { isEnrolled: true, canCancelEnrollment: true });
        await renderWith(enrolled);
        cancelButton(1)!.click();
        fixture.detectChanges();
        expect(cancelDialog().open).toBe(true);

        TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
          id: 2,
          personId: 2,
          username: 'otra',
          email: 'otra@example.test',
          roles: [],
          displayName: 'Otra Persona',
        });
        fixture.detectChanges();
        await respond({ [SESSIONS]: [enrolled] });

        expect(sessionIds()).toEqual(['1']);
        expect(cancelDialog().open).toBe(false);
        expect(toasts()).toHaveLength(0);
      });

      it('al cerrar la sesión descarta la respuesta de la cuenta anterior', async () => {
        await renderWith(session(1, 25));
        enrollButton(1)!.click();
        const request = http.expectOne(enrollmentUrl(1));
        const auth = TestBed.inject(AuthSessionService);
        auth.clearSession();
        fixture.detectChanges();
        expect(request.cancelled).toBe(false);

        auth.applyAuthenticatedProfile({
          id: 2,
          personId: 2,
          username: 'otra',
          email: 'otra@example.test',
          roles: [],
          displayName: 'Otra Persona',
        });
        fixture.detectChanges();
        await respond({ [SESSIONS]: [session(1, 25)] });
        expect(enrollButton(1)!.disabled).toBe(false);

        request.flush({ enrollmentId: 1, session: session(1, 25, { isEnrolled: true }) });
        await settle();
        expect(rowState(1)).toBe('open');
        expect(toasts()).toHaveLength(0);
      });
    });

    it('sin cupo o con la inscripción cerrada no ofrece el botón', async () => {
      signIn();
      render();
      await respond({
        [SESSIONS]: [
          session(1, 25, { status: 'FULL', isEnrollmentOpen: false }),
          session(2, 26, { remainingSeats: 0, isEnrollmentOpen: false }),
          session(3, 27, { isEnrollmentOpen: false }),
          session(4, 28, { isEnrolled: true, isEnrollmentOpen: false }),
        ],
      });

      expect([1, 2, 3].map(rowState)).toEqual(['full', 'full', 'closed']);
      expect([1, 2, 3].map(enrollButton)).toEqual([null, null, null]);
      await turnPage('next');
      expect(rowState(4)).toBe('enrolled');
      expect(enrollButton(4)).toBeNull();
    });

    it('muestra todas las líneas y sesiones, y usa los datos anteriores si faltan', async () => {
      signIn();
      render();
      await respond({
        [SESSIONS]: [
          session(1, 20, {
            lines: [
              { code: 'PJ', name: 'Programa de Jóvenes' },
              { code: 'GI', name: 'Gestión Institucional' },
              { code: 'AE', name: 'Adultos en el Escultismo' },
            ],
            schedules: [20, 21, 27].map((day) => ({
              startsAt: `2099-11-${day}T21:00:00-04:00`,
              endsAt: `2099-11-${day}T22:30:00-04:00`,
            })),
          }),
          session(2, 28, { lines: [], moduleTypeCode: 'GI', moduleTypeName: 'Línea anterior' }),
          session(3, 29),
        ],
      });

      const dates = inRow(1, 'module-date').map((item) => item.textContent);
      expect(dates).toHaveLength(3);
      ['20/11/99', '21/11/99', '27/11/99'].forEach((date, index) =>
        expect(dates[index]).toContain(date),
      );
      expect(lineCodes(1)).toEqual(['PJ', 'GI', 'AE']);
      expect(inRow(1, 'module-line')[1]?.textContent).toContain('Gestión Institucional');
      expect(lineCodes(2)).toEqual(['GI']);
      expect(inRow(3, 'module-line')).toHaveLength(0);
      expect(inRow(2, 'module-date')).toHaveLength(1);
    });

    it('distingue lo obligatorio para el nivel de la persona, para otro nivel y lo ya aprobado', async () => {
      const own = { code: 'IM_I_II', name: 'Insignia de Madera I-II' };
      const next = { code: 'IM_III', name: 'Insignia de Madera III' };
      const other = { code: 'GROUP', name: 'Nivel Grupo' };
      signIn();
      render();
      await respond({
        [BOOKLETS]: {
          start: { canStart: true, levelCode: next.code, levelName: next.name },
          booklets: [
            {
              id: 9,
              levelCode: own.code,
              levelName: own.name,
              status: 'IN_PROGRESS',
              submissions: [],
            },
            {
              id: 8,
              levelCode: other.code,
              levelName: other.name,
              status: 'LEVEL_CONFIRMED',
              submissions: [],
            },
          ],
        },
        [HISTORY]: {
          ...EMPTY_HISTORY,
          modules: [
            { moduleId: 4, approved: true, presentableToday: true },
            { moduleId: 1, approved: true, presentableToday: false },
          ],
        },
        [SESSIONS]: [
          session(1, 24, { mandatoryLevels: [other, own], isEnrolled: true }),
          session(2, 25, { mandatoryLevels: [next] }),
          session(3, 26, { mandatoryLevels: [other] }),
          session(4, 27, { mandatoryLevels: [own] }),
          session(5, 28, { mandatoryLevels: [] }),
        ],
      });

      const requirement = (id: number) => inRow(id, 'module-requirement')[0];
      const kinds = (...ids: number[]) =>
        ids.map((id) => requirement(id)?.getAttribute('data-requirement'));
      expect(kinds(1, 2, 3)).toEqual(['own', 'own', 'other']);
      expect(requirement(1)?.textContent).toContain(own.name);
      expect(requirement(1)?.textContent).not.toContain(other.name);
      expect(requirement(3)?.textContent).toContain(other.name);
      await turnPage('next');
      expect(kinds(4, 5)).toEqual(['approved', undefined]);
      expect(enrollButton(4)).not.toBeNull();
    });

    it('muestra el cuadernillo abierto con su siguiente paso y fecha límite', async () => {
      signIn();
      render();
      await respond({
        [BOOKLETS]: {
          start: { canStart: false },
          booklets: [
            {
              id: 9,
              levelName: 'Insignia de Madera I-II',
              status: 'IN_PROGRESS',
              advisory: { status: 'ACCEPTED', advisor: { fullName: 'Daniel Vargas' } },
              keyDates: {
                secondSubmission: { date: '2027-05-08', status: 'OVERDUE', overdue: true },
                thirdSubmission: { date: '2028-01-30', status: 'UPCOMING', overdue: false },
              },
              nextSubmission: { number: 2, version: 1 },
              submissions: [{ number: 1, version: 1, status: 'OBSERVED' }],
            },
          ],
        },
      });

      expect(stepId()).toBe('next-submission');
      expect(all('home-step')).toHaveLength(1);
      expect(byTestId('home-step-level')).toBeNull();
      expect(byTestId('home-step-action')?.getAttribute('href')).toBe(
        '/formacion/cuadernillo/9/envios',
      );
      expect(byTestId('home-deadline')?.textContent).toContain('08/05/27');
      expect(byTestId('home-deadline')?.querySelector('[data-status="OVERDUE"]')).not.toBeNull();
      expect(byTestId('home-booklet')?.textContent).toContain('Daniel Vargas');
    });

    it('con dos cuadernillos abiertos muestra el siguiente paso de cada uno, por nivel', async () => {
      const advisory = { status: 'ACCEPTED', advisor: { fullName: 'Daniel Vargas' } };
      signIn();
      render();
      await respond({
        [BOOKLETS]: {
          start: { canStart: false },
          booklets: [
            {
              id: 12,
              levelName: 'Insignia de Madera III',
              status: 'THIRD_SUBMISSION_APPROVED',
              advisory,
              submissions: [{ number: 3, version: 1, status: 'APPROVED' }],
            },
            {
              id: 9,
              levelName: 'Insignia de Madera I-II',
              status: 'IN_PROGRESS',
              advisory,
              nextSubmission: { number: 3, version: 2 },
              submissions: [{ number: 3, version: 1, status: 'OBSERVED' }],
            },
          ],
        },
        [ASSIGNMENTS]: [{ status: 'PENDING' }],
      });

      const steps = all('home-step');
      expect(steps.map((step) => step.getAttribute('data-step'))).toEqual([
        'next-submission',
        'awaiting-confirmation',
      ]);
      expect(
        steps.map((step) =>
          step.querySelector('[data-testid="home-step-level"]')?.textContent?.trim(),
        ),
      ).toEqual(['Insignia de Madera I-II', 'Insignia de Madera III']);
      expect(all('home-step-action').map((link) => link.getAttribute('href'))).toEqual([
        '/formacion/cuadernillo/9/envios',
        '/formacion/cuadernillo?cuadernillo=12',
      ]);
      expect(all('home-booklet').map((item) => item.getAttribute('data-booklet-id'))).toEqual([
        '9',
        '12',
      ]);
      expect(all('home-task').map((task) => task.getAttribute('data-task'))).toEqual([
        'review-assignments',
      ]);
    });

    it('destaca la primera tarea y lista las demás sin repetirla', async () => {
      signIn();
      render();
      await respond({
        [ASSIGNMENTS]: [
          { status: 'ACCEPTED', pendingSubmissionId: 22 },
          { status: 'ACCEPTED', pendingSubmissionId: null },
          { status: 'PENDING' },
        ],
        [ADVISORIES]: [
          { status: 'REQUESTED', bookletId: 1, nextSubmission: null },
          { status: 'ACCEPTED', bookletId: 2, nextSubmission: { number: 3, version: 1 } },
        ],
      });

      expect(stepId()).toBe('submissions-to-review');
      expect(byTestId('home-step-action')?.getAttribute('href')).toBe('/formacion/revisiones/22');
      expect(all('home-task').map((task) => task.getAttribute('data-task'))).toEqual([
        'review-assignments',
        'submissions-to-send',
        'advisory-requests',
      ]);
    });

    it.each([
      { booklets: [7], path: '/formacion/cuadernillo/7/envios' },
      { booklets: [7, 8], path: '/formacion/asesorias' },
    ])('lleva al asesor a los envíos que le toca hacer: $booklets', async ({ booklets, path }) => {
      signIn();
      render();
      await respond({
        [ADVISORIES]: [
          ...booklets.map((bookletId) => ({
            status: 'ACCEPTED',
            bookletId,
            nextSubmission: { number: 3, version: 1 },
          })),
          { status: 'ACCEPTED', bookletId: 9, nextSubmission: null },
        ],
      });

      expect(stepId()).toBe('submissions-to-send');
      expect(byTestId('home-step-action')?.getAttribute('href')).toBe(path);
    });

    it('no muestra envíos por hacer si el backend todavía no los informa', async () => {
      signIn();
      render();
      await respond({ [ADVISORIES]: [{ status: 'ACCEPTED', bookletId: 7 }] });

      expect(stepId()).toBe('up-to-date');
      expect(all('home-task')).toHaveLength(0);
    });

    it('pide confirmaciones y alertas solo a los roles que pueden verlas', async () => {
      signIn('DISTRICT_TRAINING_MANAGER');
      render();
      await respond({
        [CONFIRMATIONS]: [{}, {}],
        [TRACKING]: { items: [{ alerts: ['NO_REVIEWER'] }, { alerts: [] }] },
      });

      expect(stepId()).toBe('level-confirmations');
      expect(all('home-task').map((task) => task.getAttribute('data-task'))).toEqual([
        'booklet-alerts',
      ]);
    });

    it('sin rol de supervisión no consulta confirmaciones ni seguimiento', async () => {
      signIn();
      render();

      http.expectNone(CONFIRMATIONS);
      http.expectNone(TRACKING);
      await respond();
    });

    it.each([403, 404])(
      'avisa si la cuenta no tiene dirigente (%i) sin tratarlo como un fallo',
      async (status) => {
        signIn();
        render();
        await respond({
          [BOOKLETS]: status,
          [HISTORY]: status,
          [ADVISORIES]: status,
          [ASSIGNMENTS]: status,
        });

        expect(byTestId('home-no-leader')).not.toBeNull();
        expect(byTestId('home-step-error')).toBeNull();
        expect(byTestId('home-greeting')?.textContent).toContain('Ana María Rojas');
      },
    );

    it('un bloque que falla no oculta los demás y se puede reintentar', async () => {
      signIn();
      render();
      await respond({ [ADVISORIES]: 500, [SESSIONS]: [session(1, 25)] });

      expect(byTestId('home-step-error')).not.toBeNull();
      expect(byTestId('home-training')).not.toBeNull();
      expect(sessionIds()).toEqual(['1']);

      byTestId('home-step-retry')!.click();
      fixture.detectChanges();
      await respond();
      expect(byTestId('home-step-error')).toBeNull();
      expect(stepId()).toBe('up-to-date');
    });

    it('no ofrece inscribirse hasta que lo de arriba termina de cargar', async () => {
      signIn();
      render();
      http.expectOne(SESSIONS).flush([session(1, 25)]);
      // Sin `settle`: las demás peticiones siguen abiertas y no habría estabilidad.
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
      expect(sessionIds()).toEqual([]);

      await respond();
      expect(sessionIds()).toEqual(['1']);
    });

    it('a quien dicta un módulo se lo indica y no le ofrece inscribirse', async () => {
      signIn();
      render();
      await respond({ [SESSIONS]: [session(1, 25, { isInstructor: true }), session(2, 26)] });

      expect(row(1).querySelector('[data-state="instructor"]')).not.toBeNull();
      expect(row(1).querySelector('button')).toBeNull();
      expect(row(2).querySelector('button')).not.toBeNull();
    });

    it('no repite los accesos de gestión, que ya están en la navegación', async () => {
      signIn('ADMIN', 'DISTRICT_SECRETARY');
      render();
      await respond();

      expect(root.querySelector('a[href^="/admin/"], a[href^="/secretaria/"]')).toBeNull();
    });
  });
});
