import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { formatDate } from '@shared/utils/format-date';

import { TrainingCalendarPage } from './training-calendar-page';
import type { CalendarSessionApiDto } from './training-calendar.models';

describe('TrainingCalendarPage', () => {
  function textOf(fixture: { nativeElement: HTMLElement }): string {
    return fixture.nativeElement.textContent ?? '';
  }

  describe('contrato HTTP', () => {
    let http: HttpTestingController;

    const openSession: CalendarSessionApiDto = {
      id: 42,
      moduleCode: 'AE-LID',
      moduleName: 'Sesión HTTP',
      moduleTypeCode: 'AE',
      moduleTypeName: 'Adultos en el Escultismo',
      startsAt: new Date(Date.now() + 86_400_000).toISOString(),
      endsAt: new Date(Date.now() + 100_000_000).toISOString(),
      location: 'Casa Scout',
      status: 'OPEN',
      capacity: 10,
      enrolledCount: 9,
      remainingSeats: 1,
      isEnrolled: false,
      isEnrollmentOpen: true,
    };

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [TrainingCalendarPage],
        providers: [
          provideRouter([]),
          provideHttpClient(),
          provideHttpClientTesting(),
        ],
      }).compileComponents();
      http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
      http.verify();
    });

    it('pinta el GET y actualiza la tarjeta tras POST 201', () => {
      TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
        id: 2,
        personId: 2,
        username: 'pablo.rocha',
        email: 'pablo.rocha@example.test',
        roles: ['ADMIN'],
        displayName: 'pablo.rocha',
      });

      const fixture = TestBed.createComponent(TrainingCalendarPage);
      fixture.detectChanges();
      http.expectOne('/api/v1/calendar/sessions').flush([openSession]);
      fixture.detectChanges();

      expect(textOf(fixture)).toContain('Sesión HTTP');
      expect(textOf(fixture)).toContain('Programar módulo');

      const enroll = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
      ].find((button) => button.textContent?.includes('Inscribirme')) as HTMLButtonElement;
      enroll.click();
      fixture.detectChanges();

      const confirm = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
      ].find((button) => button.textContent?.includes('Confirmar inscripción')) as HTMLButtonElement;
      confirm.click();

      const req = http.expectOne('/api/v1/calendar/sessions/42/enrollments');
      expect(req.request.method).toBe('POST');
      req.flush({
        enrollmentId: 1,
        session: {
          ...openSession,
          isEnrolled: true,
          isEnrollmentOpen: true,
          enrolledCount: 10,
          remainingSeats: 0,
          status: 'FULL',
        },
      });
      fixture.detectChanges();

      expect(textOf(fixture)).toContain('Inscrito');
      const toasts = TestBed.inject(NotificationToastService).toasts();
      expect(toasts).toHaveLength(1);
      expect(toasts[0]!.kind).toBe('success');
      expect(toasts[0]!.message).toContain(openSession.moduleName);
    });

    it('muestra el botón Programar módulo para ADULT_RESOURCES_COORDINATOR y lo oculta para otros roles', () => {
      TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
        id: 3,
        personId: 3,
        username: 'daniel.vargas',
        email: 'daniel.vargas@example.test',
        roles: ['ADULT_RESOURCES_COORDINATOR'],
        displayName: 'Daniel Vargas',
      });

      const caeFixture = TestBed.createComponent(TrainingCalendarPage);
      caeFixture.detectChanges();
      http.expectOne('/api/v1/calendar/sessions').flush([openSession]);
      caeFixture.detectChanges();
      expect(textOf(caeFixture)).toContain('Programar módulo');
      caeFixture.destroy();

      TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
        id: 4,
        personId: 4,
        username: 'comisionado',
        email: 'comisionado@example.test',
        roles: ['BRANCH_COMMISSIONER'],
        displayName: 'Comisionado',
      });
      const otherFixture = TestBed.createComponent(TrainingCalendarPage);
      otherFixture.detectChanges();
      http.expectOne('/api/v1/calendar/sessions').flush([openSession]);
      otherFixture.detectChanges();
      expect(textOf(otherFixture)).not.toContain('Programar módulo');
    });

    it('muestra lugar, inscritos y, solo si hay límite, los cupos que quedan', () => {
      const unlimitedSession: CalendarSessionApiDto = {
        ...openSession,
        id: 43,
        moduleName: 'Sesión Virtual',
        location: 'https://meet.google.com/scout-cbba',
        capacity: null,
        enrolledCount: 2,
        remainingSeats: null,
      };

      const fixture = TestBed.createComponent(TrainingCalendarPage);
      fixture.detectChanges();
      http.expectOne('/api/v1/calendar/sessions').flush([openSession, unlimitedSession]);
      fixture.detectChanges();

      const text = textOf(fixture);
      expect(text).toContain('Casa Scout');
      expect(text).toContain('https://meet.google.com/scout-cbba');
      const [limited, unlimited] = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll(
          '[data-testid="module-occupancy"]',
        ),
      ].map((item) => item.textContent);
      expect(limited).toMatch(/1 cupo/);
      expect(limited).toContain('9');
      expect(unlimited).toContain('2');
      expect(unlimited).not.toMatch(/cupo|límite/);
    });

    it('muestra el nombre del disertante y la insignia Interno o Externo en las tarjetas del calendario', () => {
      const fixture = TestBed.createComponent(TrainingCalendarPage);
      fixture.detectChanges();
      http.expectOne('/api/v1/calendar/sessions').flush([
        {
          ...openSession,
          id: 50,
          moduleName: 'Sesión con Interno',
          instructor: {
            type: 'INTERNAL',
            fullName: 'Daniel Vargas',
            phone: null,
            institution: null,
            personId: 5,
            userId: 5,
            partNumber: 1,
          },
          instructors: [
            {
              type: 'INTERNAL',
              fullName: 'Daniel Vargas',
              phone: null,
              institution: null,
              personId: 5,
              userId: 5,
              partNumber: 1,
            },
          ],
        },
        {
          ...openSession,
          id: 51,
          moduleName: 'Sesión con Externo',
          instructor: {
            type: 'EXTERNAL',
            fullName: 'Dra. Elena Morales',
            phone: '70712345',
            institution: 'Cruz Roja Boliviana',
            personId: null,
            userId: null,
            partNumber: 1,
          },
          instructors: [
            {
              type: 'EXTERNAL',
              fullName: 'Dra. Elena Morales',
              phone: '70712345',
              institution: 'Cruz Roja Boliviana',
              personId: null,
              userId: null,
              partNumber: 1,
            },
          ],
        },
      ]);
      fixture.detectChanges();

      const text = textOf(fixture);
      expect(text).toContain('Daniel Vargas');
      expect(text).toContain('Interno');
      expect(text).toContain('Dra. Elena Morales');
      expect(text).toContain('Externo');
      expect(text).toContain('Cruz Roja Boliviana');
    });

    it('muestra todos los disertantes con InstructorBadgeComponent en el diálogo de inscripción', () => {
      const multiInstructorSession: CalendarSessionApiDto = {
        ...openSession,
        id: 52,
        moduleName: 'Sesión Multi-Disertante',
        instructor: {
          type: 'INTERNAL',
          fullName: 'Daniel Vargas',
          phone: null,
          institution: null,
          personId: 5,
          userId: 5,
          partNumber: 1,
        },
        instructors: [
          {
            type: 'INTERNAL',
            fullName: 'Daniel Vargas',
            phone: null,
            institution: null,
            personId: 5,
            userId: 5,
            partNumber: 1,
          },
          {
            type: 'EXTERNAL',
            fullName: 'Dra. Elena Morales',
            phone: '70712345',
            institution: 'Cruz Roja Boliviana',
            personId: null,
            userId: null,
            partNumber: 2,
          },
        ],
      };

      const fixture = TestBed.createComponent(TrainingCalendarPage);
      fixture.detectChanges();
      http.expectOne('/api/v1/calendar/sessions').flush([multiInstructorSession]);
      fixture.detectChanges();

      const enrollBtn = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
      ].find((button) => button.textContent?.includes('Inscribirme')) as HTMLButtonElement;
      enrollBtn.click();
      fixture.detectChanges();

      const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
      const badges = [...dialog.querySelectorAll('app-instructor-badge')];
      expect(badges).toHaveLength(2);
      expect(dialog.textContent).toContain('Disertantes');
      expect(dialog.textContent).toContain('Daniel Vargas');
      expect(dialog.textContent).toContain('Interno');
      expect(dialog.textContent).toContain('Dra. Elena Morales');
      expect(dialog.textContent).toContain('Externo');
      expect(dialog.textContent).toContain('Cruz Roja Boliviana');
    });

    it('muestra todas las sesiones y líneas de la programación en la tarjeta y en el diálogo', () => {
      const later = new Date(Date.now() + 2 * 86_400_000).toISOString();
      const fixture = TestBed.createComponent(TrainingCalendarPage);
      fixture.detectChanges();
      http.expectOne('/api/v1/calendar/sessions').flush([
        {
          ...openSession,
          endsAt: later,
          schedules: [
            { startsAt: openSession.startsAt, endsAt: openSession.startsAt },
            { startsAt: later, endsAt: later },
          ],
          lines: [
            { code: 'PJ', name: 'Programa de Jóvenes' },
            { code: 'GI', name: 'Gestión Institucional' },
            { code: 'AE', name: 'Adultos en el Escultismo' },
          ],
        },
      ]);
      fixture.detectChanges();

      const root = fixture.nativeElement as HTMLElement;
      const card = root.querySelector('app-module-detail-card')!;
      const when = [...card.querySelectorAll('[data-testid="module-date"]')];
      expect(when).toHaveLength(2);
      expect(when[1]!.textContent).toContain(formatDate(later, 'long'));
      const codesIn = (element: Element) =>
        [...element.querySelectorAll('[data-testid="module-line-code"]')].map((code) =>
          code.textContent?.trim(),
        );
      expect(codesIn(card)).toEqual(['PJ', 'GI', 'AE']);
      const line = card.querySelector('[data-testid="module-line"]')!;
      expect(line.getAttribute('title')).toBe('Programa de Jóvenes');
      expect(line.querySelector('.sr-only')?.textContent).toContain('Programa de Jóvenes');

      card.querySelector('button')!.click();
      fixture.detectChanges();
      const dialog = root.querySelector('dialog')!;
      expect(dialog.textContent).toContain(formatDate(later, 'long'));
      expect(codesIn(dialog)).toEqual(['PJ', 'GI', 'AE']);
    });

    it('muestra programaciones canceladas con insignia Cancelado coherente entre el contador mensual y la lista sin botón de inscripción', () => {
      const originalMatchMedia = globalThis.matchMedia;
      globalThis.matchMedia = ((query: string) => ({ matches: false, media: query })) as typeof matchMedia;
      try {
        const now = new Date();
        const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 0, 0);
        const dayOfMonth = String(target.getDate());
        const cancelledSession: CalendarSessionApiDto = {
          ...openSession,
          id: 99,
          moduleName: 'Módulo Cancelado E2E',
          startsAt: target.toISOString(),
          endsAt: new Date(target.getTime() + 3_600_000).toISOString(),
          status: 'CANCELLED',
          remainingSeats: 5,
          isEnrolled: false,
          isEnrollmentOpen: false,
        };

        const fixture = TestBed.createComponent(TrainingCalendarPage);
        fixture.detectChanges();
        http.expectOne('/api/v1/calendar/sessions').flush([cancelledSession]);
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        expect(root.textContent).toContain('Módulo Cancelado E2E');
        expect(root.textContent).toContain('Cancelado');
        const enrollBtn = [...root.querySelectorAll('button')].find((b) =>
          b.textContent?.includes('Inscribirme'),
        );
        expect(enrollBtn).toBeUndefined();

        // Si cambió de mes por +1 día (fin de mes), avanzar un mes para ubicar la celda
        if (target.getMonth() !== now.getMonth()) {
          const nextMonthBtn = root.querySelector('button[aria-label="Mes siguiente"]') as HTMLButtonElement;
          nextMonthBtn.click();
          fixture.detectChanges();
        }

        const dayBtn = [...root.querySelectorAll('button')].find((b) => {
          const spans = [...b.querySelectorAll('span')];
          return (
            spans.some((s) => s.textContent?.trim() === dayOfMonth) &&
            spans.some((s) => s.textContent?.trim() === '1')
          );
        });
        expect(dayBtn).toBeTruthy();

        expect(dayBtn!.getAttribute('aria-label')).toContain(
          formatDate(cancelledSession.startsAt, 'long'),
        );
        dayBtn!.click();
        fixture.detectChanges();

        const cards = [...root.querySelectorAll('app-module-detail-card')];
        expect(cards).toHaveLength(1);
        expect(cards[0]?.textContent).toContain('Módulo Cancelado E2E');
        expect(cards[0]?.textContent).toContain('Cancelado');
      } finally {
        globalThis.matchMedia = originalMatchMedia;
      }
    });
  });

  describe('programaciones de varias sesiones', () => {
    const URL = '/api/v1/calendar/sessions';
    let http: HttpTestingController;

    const at = (day: string, hour: string) => `${day}T${hour}:00-04:00`;
    const withoutSchedules: CalendarSessionApiDto = {
      id: 7,
      moduleCode: '7',
      moduleName: 'Primeros auxilios',
      moduleTypeCode: 'PJ',
      moduleTypeName: 'Programa de Jóvenes',
      startsAt: at('2027-01-01', '20:00'),
      endsAt: at('2027-02-02', '18:00'),
      location: null,
      status: 'OPEN',
      capacity: 10,
      enrolledCount: 1,
      remainingSeats: 9,
      isEnrolled: false,
      isEnrollmentOpen: true,
    };
    const multi: CalendarSessionApiDto = {
      ...withoutSchedules,
      schedules: [
        { startsAt: at('2027-01-01', '20:00'), endsAt: at('2027-01-01', '21:00') },
        { startsAt: at('2027-01-03', '09:00'), endsAt: at('2027-01-03', '10:00') },
        { startsAt: at('2027-01-03', '15:00'), endsAt: at('2027-01-03', '16:00') },
        { startsAt: at('2027-02-02', '17:00'), endsAt: at('2027-02-02', '18:00') },
      ],
    };
    const enrolled: CalendarSessionApiDto = {
      ...multi,
      isEnrolled: true,
      canCancelEnrollment: true,
    };

    beforeEach(async () => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date(at('2027-01-01', '08:00')) });
      await TestBed.configureTestingModule({
        imports: [TrainingCalendarPage],
        providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
      }).compileComponents();
      http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
      http.verify();
      document.querySelectorAll('[data-test-host]').forEach((host) => host.remove());
      vi.useRealTimers();
    });

    async function render(sessions: readonly CalendarSessionApiDto[], signedIn = true) {
      if (signedIn) {
        TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
          id: 2,
          personId: 2,
          username: 'pablo.rocha',
          email: 'pablo.rocha@example.test',
          roles: ['LEADER'],
          displayName: 'Pablo Rocha',
        });
      }
      const fixture = TestBed.createComponent(TrainingCalendarPage);
      const root = fixture.nativeElement as HTMLElement;
      // El foco solo funciona dentro del documento.
      root.setAttribute('data-test-host', '');
      document.body.append(root);
      fixture.detectChanges();
      http.expectOne(URL).flush(sessions);
      await fixture.whenStable();

      const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
      const byId = (id: string) => all(`[data-testid="${id}"]`);
      const day = (isoDate: string) => all(`[data-date="${isoDate}"]`)[0]!;
      const click = async (element: HTMLElement) => {
        element.focus();
        element.click();
        await fixture.whenStable();
      };
      const button = (id: string) => byId(id)[0]!.querySelector('button')!;
      const cards = () => all('app-module-detail-card');
      const countOn = (isoDate: string) =>
        Number(day(isoDate).querySelector('[data-testid="day-count"]')?.textContent ?? 0);
      const openCancel = () => click(button('cancel-enrollment'));
      const confirmCancel = () => click(button('cancel-enrollment-confirm'));
      const cancelDialogOpen = () =>
        root.querySelector<HTMLDialogElement>('app-cancel-enrollment-dialog dialog')!.open;
      return { fixture, root, all, byId, day, click, button, cards, countOn, openCancel, confirmCancel, cancelDialogOpen };
    }

    const toasts = () => TestBed.inject(NotificationToastService).toasts();

    it('marca cada día con sesión y cuenta una vez la programación con dos sesiones ese día', async () => {
      const { countOn, day, click, all } = await render([multi], false);

      expect(['2027-01-01', '2027-01-02', '2027-01-03'].map(countOn)).toEqual([1, 0, 1]);
      expect(day('2027-01-03').getAttribute('aria-label')).toMatch(/\b1\b/);
      expect(day('2027-01-02').getAttribute('aria-label')).toBe(formatDate('2027-01-02', 'long'));

      await click(all('app-training-calendar-month button[aria-label="Mes siguiente"]')[0]!);
      expect(countOn('2027-02-02')).toBe(1);
    });

    it('al elegir un día intermedio lista la programación con todas sus sesiones y señala las de ese día', async () => {
      const other: CalendarSessionApiDto = {
        ...multi,
        id: 8,
        startsAt: at('2027-01-03', '08:00'),
        endsAt: at('2027-01-03', '08:30'),
        schedules: [{ startsAt: at('2027-01-03', '08:00'), endsAt: at('2027-01-03', '08:30') }],
      };
      const { byId, cards, click, day, all } = await render([multi, other], false);
      expect(byId('module-on-day')).toHaveLength(0);

      await click(day('2027-01-03'));

      expect(day('2027-01-03').getAttribute('aria-pressed')).toBe('true');
      expect(all('[data-session-id]').map((item) => item.dataset['sessionId'])).toEqual(['8', '7']);
      const [single, several] = cards();
      expect(single!.querySelector('[data-testid="module-on-day"]')).toBeNull();
      const lines = [...several!.querySelectorAll('[data-testid="module-date"]')];
      expect(lines.map((line) => !!line.querySelector('[data-testid="module-on-day"]'))).toEqual([
        false,
        true,
        true,
        false,
      ]);

      await click(day('2027-01-02'));
      expect(cards()).toHaveLength(0);
    });

    it('con un backend sin detalle de sesiones marca solo el día de inicio', async () => {
      const { byId, cards, click, countOn, day } = await render(
        [{ ...withoutSchedules, endsAt: at('2027-01-04', '18:00') }],
        false,
      );

      expect(['2027-01-01', '2027-01-03', '2027-01-04'].map(countOn)).toEqual([1, 0, 0]);
      await click(day('2027-01-01'));
      expect(cards()).toHaveLength(1);
      expect(byId('module-on-day')).toHaveLength(0);
    });

    it('mantiene en el mes y en la lista una programación ya empezada', async () => {
      vi.setSystemTime(new Date(at('2027-01-04', '00:30')));
      const ended: CalendarSessionApiDto = {
        ...withoutSchedules,
        id: 9,
        endsAt: at('2027-01-03', '23:30'),
      };
      const { all, countOn } = await render([multi, ended], false);

      expect(all('[data-session-id]').map((item) => item.dataset['sessionId'])).toEqual(['7']);
      expect(countOn('2027-01-01')).toBe(1);
      expect(countOn('2027-01-03')).toBe(1);
    });

    it('muestra los niveles obligatorios en la tarjeta y el diálogo, y nada si no hay', async () => {
      const { byId, cards, click, button } = await render([
        {
          ...multi,
          mandatoryLevels: [
            { code: 'IM', name: 'Insignia de Madera I-II' },
            { code: 'NG', name: 'Nivel Grupo' },
          ],
        },
        { ...multi, id: 8, mandatoryLevels: [] },
        { ...multi, id: 9 },
      ]);

      expect(byId('module-requirement')).toHaveLength(1);
      const text = cards()[0]!.querySelector('[data-testid="module-requirement"]')!.textContent;
      expect(text).toContain('Insignia de Madera I-II');
      expect(text).toContain('Nivel Grupo');

      const [dialog] = byId('enroll-dialog');
      const enroll = (index: number) => byId('module-enroll')[index]!.querySelector('button')!;
      await click(enroll(0));
      expect(dialog!.textContent).toContain('Insignia de Madera I-II');
      const rows = dialog!.querySelectorAll('dt').length;
      await click(button('enroll-close'));
      await click(enroll(1));
      expect(dialog!.querySelectorAll('dt')).toHaveLength(rows - 1);
    });

    it('ofrece cancelar solo a quien está inscrito y todavía puede', async () => {
      const { byId, button } = await render([
        enrolled,
        { ...enrolled, id: 8, canCancelEnrollment: false },
        { ...multi, id: 9, isEnrolled: true },
        { ...multi, id: 10 },
      ]);

      expect(byId('cancel-enrollment')).toHaveLength(1);
      expect(button('cancel-enrollment').getAttribute('aria-label')).toContain(multi.moduleName);
    });

    it('no ofrece cancelar a un visitante', async () => {
      const { byId } = await render([multi], false);
      expect(byId('cancel-enrollment')).toHaveLength(0);
    });

    it('cancela una sola vez, actualiza la tarjeta y conserva el foco en ella', async () => {
      const page = await render([enrolled, { ...multi, id: 8, moduleName: 'Otro módulo' }]);

      await page.openCancel();
      expect(page.cancelDialogOpen()).toBe(true);
      const dialogText = page.root.querySelector('app-cancel-enrollment-dialog')!.textContent;
      expect(dialogText).toContain(multi.moduleName);
      expect(dialogText).toContain(formatDate(multi.endsAt, 'long'));

      await page.confirmCancel();
      await page.confirmCancel();
      const request = http.expectOne(`${URL}/7/enrollments/me`);
      expect(request.request.method).toBe('DELETE');
      request.flush({ ...multi, enrolledCount: 0, remainingSeats: 10 });
      await page.fixture.whenStable();

      expect(page.cancelDialogOpen()).toBe(false);
      expect(page.byId('cancel-enrollment')).toHaveLength(0);
      expect(page.cards()).toHaveLength(2);
      expect(page.cards()[0]!.textContent).toContain('10 cupos');
      expect(toasts()).toMatchObject([
        { kind: 'success', message: expect.stringContaining(multi.moduleName) },
      ]);
      expect(document.activeElement).toBe(page.all('[data-session-id="7"]')[0]);
    });

    it('conservar la inscripción no llama al servidor', async () => {
      const page = await render([enrolled]);

      await page.openCancel();
      await page.click(page.button('cancel-enrollment-keep'));

      expect(page.cancelDialogOpen()).toBe(false);
      expect(document.activeElement).toBe(page.button('cancel-enrollment'));
    });

    it.each([
      { status: 409, reloaded: [{ ...enrolled, canCancelEnrollment: false }], focus: '[data-session-id="7"]' },
      { status: 404, reloaded: [], focus: '[data-testid="calendar-list-title"]' },
    ])(
      'ante un $status avisa y recarga sin ocultar la lista ni perder el foco',
      async ({ status, reloaded, focus }) => {
        const page = await render([enrolled]);

        await page.openCancel();
        await page.confirmCancel();
        http
          .expectOne(`${URL}/7/enrollments/me`)
          .flush({ status, detail: 'Motivo del servidor' }, { status, statusText: 'Error' });
        await page.fixture.whenStable();

        expect(page.cancelDialogOpen()).toBe(false);
        expect(toasts()).toMatchObject([{ kind: 'error', message: 'Motivo del servidor' }]);
        expect(page.cards()).toHaveLength(1);

        http.expectOne(URL).flush(reloaded);
        await page.fixture.whenStable();
        expect(page.byId('cancel-enrollment')).toHaveLength(0);
        expect(page.cards()).toHaveLength(reloaded.length);
        expect(document.activeElement).toBe(page.all(focus)[0]);
      },
    );

    it('si la recarga también falla conserva la lista a la vista', async () => {
      const page = await render([enrolled]);

      await page.openCancel();
      await page.confirmCancel();
      http
        .expectOne(`${URL}/7/enrollments/me`)
        .flush(null, { status: 409, statusText: 'Conflict' });
      await page.fixture.whenStable();
      http.expectOne(URL).flush(null, { status: 500, statusText: 'Error' });
      await page.fixture.whenStable();

      expect(page.cards()).toHaveLength(1);
      expect(page.byId('outdated-notice')).toHaveLength(1);
      expect(page.button('cancel-enrollment').disabled).toBe(true);

      await page.click(page.button('outdated-retry'));
      http.expectOne(URL).flush([multi]);
      await page.fixture.whenStable();
      expect(page.byId('outdated-notice')).toHaveLength(0);
      expect(page.byId('cancel-enrollment')).toHaveLength(0);
      expect(page.all('[data-session-id="7"]')).toContain(document.activeElement);
    });

    it('ante un rechazo sin conflicto no recarga y permite reintentar', async () => {
      const page = await render([enrolled]);

      await page.openCancel();
      await page.confirmCancel();
      http
        .expectOne(`${URL}/7/enrollments/me`)
        .flush(null, { status: 400, statusText: 'Bad Request' });
      await page.fixture.whenStable();

      expect(toasts()).toMatchObject([{ kind: 'error' }]);
      expect(document.activeElement).toBe(page.button('cancel-enrollment'));
      await page.openCancel();
      await page.confirmCancel();
      http.expectOne(`${URL}/7/enrollments/me`).flush(multi);
    });

    describe.each([0, 500])('cancelación sin respuesta (%i)', (status) => {
      async function lose() {
        const page = await render([enrolled]);
        await page.openCancel();
        await page.confirmCancel();
        const request = http.expectOne(`${URL}/7/enrollments/me`);
        if (status === 0) {
          request.error(new ProgressEvent('error'));
        } else {
          request.flush({ detail: 'Motivo del servidor' }, { status, statusText: 'Error' });
        }
        await page.fixture.whenStable();

        expect(page.cancelDialogOpen()).toBe(false);
        expect(page.button('cancel-enrollment').disabled).toBe(true);
        expect(toasts()).toHaveLength(1);
        expect(toasts()[0]!.message).not.toContain('Motivo del servidor');
        return page;
      }

      it('si se canceló, lo refleja', async () => {
        const page = await lose();
        http.expectOne(URL).flush([multi]);
        await page.fixture.whenStable();

        expect(page.byId('cancel-enrollment')).toHaveLength(0);
        expect(toasts().at(-1)).toMatchObject({ kind: 'success' });
        expect(document.activeElement).toBe(page.all('[data-session-id="7"]')[0]);
      });

      it('si no se canceló, permite repetirlo', async () => {
        const page = await lose();
        http.expectOne(URL).flush([enrolled]);
        await page.fixture.whenStable();

        expect(toasts().map(({ kind }) => kind)).not.toContain('success');
        await page.openCancel();
        await page.confirmCancel();
        http.expectOne(`${URL}/7/enrollments/me`).flush(multi);
      });

      it('si la lectura también falla, conserva los datos hasta poder leer', async () => {
        const page = await lose();
        http.expectOne(URL).flush(null, { status: 503, statusText: 'Error' });
        await page.fixture.whenStable();

        expect(page.byId('outdated-notice')).toHaveLength(1);
        expect(page.button('cancel-enrollment').disabled).toBe(true);
        await page.click(page.button('outdated-retry'));
        http.expectOne(URL).flush([multi]);
        await page.fixture.whenStable();
        expect(toasts().at(-1)).toMatchObject({ kind: 'success' });
      });
    });

    describe('inscripción', () => {
      const ENROLL = `${URL}/7/enrollments`;
      const conflict = { status: 409, statusText: 'Conflict' };
      const other: CalendarSessionApiDto = { ...multi, id: 8, moduleName: 'Otro módulo' };

      type Page = Awaited<ReturnType<typeof render>>;
      const cardOf = (page: Page, id: number) => page.all(`[data-session-id="${id}"]`)[0]!;
      const enrollAction = (page: Page, id: number) =>
        cardOf(page, id).querySelector<HTMLButtonElement>('[data-testid="module-enroll"] button');
      const stateOf = (page: Page, id: number) =>
        cardOf(page, id)
          .querySelector('[data-testid="module-status"]')
          ?.getAttribute('data-state');
      const dialog = (page: Page) =>
        page.byId('enroll-dialog')[0]!.querySelector('dialog')!;
      const inDialog = (page: Page, id: string) =>
        dialog(page).querySelector<HTMLElement>(`[data-testid="${id}"]`);
      const confirmButton = (page: Page) =>
        inDialog(page, 'enroll-confirm')!.querySelector('button')!;

      async function submit(page: Page, id = 7): Promise<void> {
        await page.click(enrollAction(page, id)!);
        await page.click(confirmButton(page));
      }

      async function answer(
        page: Page,
        url: string,
        body: object | null,
        options?: { status: number; statusText: string },
      ): Promise<void> {
        http.expectOne(url).flush(body, options);
        await page.fixture.whenStable();
      }

      it.each([
        { name: 'ya inscrita', fresh: enrolled, state: 'enrolled' },
        { name: 'disertante', fresh: { ...multi, isInstructor: true }, state: 'instructor' },
        { name: 'cerrada', fresh: { ...multi, isEnrollmentOpen: false }, state: 'closed' },
        { name: 'sin cupo', fresh: { ...multi, remainingSeats: 0 }, state: 'full' },
        { name: 'cancelada', fresh: { ...multi, status: 'CANCELLED' as const }, state: 'cancelled' },
      ])(
        'tras un 409 toma el estado de la lectura nueva: $name',
        async ({ fresh, state }) => {
          const page = await render([multi]);
          await submit(page);
          await answer(page, ENROLL, { detail: 'Motivo sobre el cupo' }, conflict);

          expect(dialog(page).open).toBe(true);
          expect(inDialog(page, 'enroll-reason')!.textContent).toContain('Motivo sobre el cupo');
          expect(stateOf(page, 7)).toBe('open');
          expect(confirmButton(page).disabled).toBe(true);
          await page.click(confirmButton(page));

          await answer(page, URL, [fresh]);
          expect(dialog(page).open).toBe(false);
          expect(stateOf(page, 7)).toBe(state);
          expect(toasts()).toMatchObject([{ kind: 'error', message: 'Motivo sobre el cupo' }]);
          expect(document.activeElement).toBe(cardOf(page, 7));
        },
      );

      it('si la programación desaparece, cierra el diálogo y lleva el foco al título', async () => {
        const page = await render([multi, other]);
        await submit(page);
        await answer(page, ENROLL, { detail: 'Motivo' }, conflict);
        await answer(page, URL, [other]);

        expect(dialog(page).open).toBe(false);
        expect(toasts()).toMatchObject([{ kind: 'error', message: 'Motivo' }]);
        expect(document.activeElement).toBe(page.byId('calendar-list-title')[0]);
      });

      it.each([null, { detail: 'Un cupo cambió' }])(
        'con cupos ilimitados, un 409 (%o) no inventa un cupo y permite volver a confirmar',
        async (body) => {
          const unlimited = { ...multi, capacity: null, remainingSeats: null };
          const page = await render([unlimited]);
          await submit(page);
          await answer(page, ENROLL, body, conflict);
          await answer(page, URL, [{ ...unlimited, enrolledCount: 4 }]);

          expect(stateOf(page, 7)).toBe('open');
          expect(dialog(page).open).toBe(true);
          expect(inDialog(page, 'enroll-reason')!.textContent!.trim()).not.toBe('');
          expect(dialog(page).contains(document.activeElement)).toBe(true);
          expect(toasts()).toHaveLength(0);

          expect(confirmButton(page).disabled).toBe(false);
          await page.click(confirmButton(page));
          await answer(page, ENROLL, { enrollmentId: 1, session: { ...unlimited, isEnrolled: true } });
          expect(stateOf(page, 7)).toBe('enrolled');
          expect(dialog(page).open).toBe(false);
        },
      );

      it('si falla la lectura conserva los datos y no deja confirmar hasta actualizarlos', async () => {
        const page = await render([multi, other]);
        await submit(page);
        await answer(page, ENROLL, { detail: 'Motivo' }, conflict);
        await answer(page, URL, null, { status: 503, statusText: 'Error' });

        expect(page.cards()).toHaveLength(2);
        expect(stateOf(page, 7)).toBe('open');
        expect(inDialog(page, 'outdated-notice')).not.toBeNull();
        expect(inDialog(page, 'enroll-reason')).not.toBeNull();
        expect(confirmButton(page).disabled).toBe(true);

        await page.click(inDialog(page, 'enroll-close')!.querySelector('button')!);
        expect(enrollAction(page, 7)!.disabled).toBe(true);
        expect(enrollAction(page, 8)!.disabled).toBe(false);

        await page.click(page.button('outdated-retry'));
        await answer(page, URL, [multi, other]);
        expect(page.byId('outdated-notice')).toHaveLength(0);
        expect(enrollAction(page, 7)!.disabled).toBe(false);
      });

      it('reintentar desde el diálogo vuelve a habilitar la confirmación', async () => {
        const page = await render([multi]);
        await submit(page);
        await answer(page, ENROLL, { detail: 'Motivo' }, conflict);
        await answer(page, URL, null, { status: 500, statusText: 'Error' });

        await page.click(inDialog(page, 'outdated-retry')!.querySelector('button')!);
        await answer(page, URL, [multi]);

        expect(dialog(page).open).toBe(true);
        expect(inDialog(page, 'outdated-notice')).toBeNull();
        expect(confirmButton(page).disabled).toBe(false);
        expect(dialog(page).contains(document.activeElement)).toBe(true);
      });

      it('descarta una lectura anterior a otra inscripción sin perder el conflicto', async () => {
        const page = await render([multi, other]);
        await submit(page);
        await answer(page, ENROLL, { detail: 'Motivo' }, conflict);
        const stale = http.expectOne(URL);
        await page.click(inDialog(page, 'enroll-close')!.querySelector('button')!);

        await submit(page, 8);
        const enrolledOther = { ...other, isEnrolled: true };
        await answer(page, `${URL}/8/enrollments`, { enrollmentId: 1, session: enrolledOther });

        expect(stale.cancelled).toBe(true);
        await answer(page, URL, [{ ...multi, remainingSeats: 0 }, enrolledOther]);
        expect([7, 8].map((id) => stateOf(page, id))).toEqual(['full', 'enrolled']);
      });

      it.each([400, 401, 403])(
        'un rechazo sin conflicto (%i) deja el diálogo listo para reintentar, sin pedir la lista',
        async (status) => {
          const page = await render([multi]);
          await submit(page);
          await answer(page, ENROLL, null, { status, statusText: 'Error' });

          http.expectNone(URL);
          expect(inDialog(page, 'enroll-reason')).not.toBeNull();
          expect(confirmButton(page).disabled).toBe(false);
        },
      );

      describe.each([0, 500])('sin respuesta (%i)', (status) => {
        const reason = (page: Page) => inDialog(page, 'enroll-reason')!.textContent!.trim();

        async function lose(): Promise<Page> {
          const page = await render([multi, other]);
          await submit(page);
          const request = http.expectOne(ENROLL);
          if (status === 0) {
            request.error(new ProgressEvent('error'));
          } else {
            request.flush({ detail: 'Motivo del servidor' }, { status, statusText: 'Error' });
          }
          await page.fixture.whenStable();

          expect(dialog(page).open).toBe(true);
          expect(confirmButton(page).disabled).toBe(true);
          expect(reason(page)).not.toBe('');
          expect(reason(page)).not.toContain('Motivo del servidor');
          return page;
        }

        it('si se guardó, cierra el diálogo y lo confirma', async () => {
          const page = await lose();
          await answer(page, URL, [enrolled, other]);

          expect(dialog(page).open).toBe(false);
          expect(stateOf(page, 7)).toBe('enrolled');
          expect(toasts()).toMatchObject([
            { kind: 'success', message: expect.stringContaining(multi.moduleName) },
          ]);
          expect(document.activeElement).toBe(cardOf(page, 7));
        });

        it('si no se guardó, permite repetirlo desde el mismo diálogo', async () => {
          const page = await lose();
          const uncertain = reason(page);
          await answer(page, URL, [multi, other]);

          expect(dialog(page).open).toBe(true);
          expect(reason(page)).not.toBe(uncertain);
          expect(toasts()).toHaveLength(0);
          expect(dialog(page).contains(document.activeElement)).toBe(true);
          await page.click(confirmButton(page));
          await answer(page, ENROLL, { enrollmentId: 1, session: enrolled });
          expect(stateOf(page, 7)).toBe('enrolled');
        });

        it('si no se guardó y ya no se puede, cierra el diálogo con un solo aviso', async () => {
          const page = await lose();
          await answer(page, URL, [{ ...multi, isEnrollmentOpen: false }, other]);

          expect(dialog(page).open).toBe(false);
          expect(toasts()).toMatchObject([{ kind: 'error' }]);
        });

        it('si la lectura también falla, conserva los datos y permite reintentarla', async () => {
          const page = await lose();
          await answer(page, URL, null, { status: 503, statusText: 'Error' });

          expect(page.cards()).toHaveLength(2);
          expect(inDialog(page, 'outdated-notice')).not.toBeNull();
          expect(confirmButton(page).disabled).toBe(true);

          await page.click(inDialog(page, 'outdated-retry')!.querySelector('button')!);
          await answer(page, URL, [enrolled, other]);
          expect(dialog(page).open).toBe(false);
          expect(toasts()).toMatchObject([{ kind: 'success' }]);
        });

        it('si se cierra el diálogo antes de la lectura, comunica el resultado fuera', async () => {
          const page = await lose();
          await page.click(inDialog(page, 'enroll-close')!.querySelector('button')!);
          await answer(page, URL, [enrolled, other]);

          expect(toasts()).toMatchObject([{ kind: 'success' }]);
        });
      });

      it('si la lectura falla con otro 4xx, conserva la lista', async () => {
        const page = await render([multi, other]);
        await submit(page);
        await answer(page, ENROLL, { detail: 'Motivo' }, conflict);
        await answer(page, URL, null, { status: 404, statusText: 'Error' });

        expect(page.cards()).toHaveLength(2);
        expect(dialog(page).open).toBe(true);
        expect(inDialog(page, 'outdated-notice')).not.toBeNull();
        expect(confirmButton(page).disabled).toBe(true);
      });

      it.each([401, 403])(
        'si la lectura pierde el acceso (%i), retira la lista y lleva el foco al título',
        async (status) => {
          const page = await render([multi, other]);
          await submit(page);
          await answer(page, ENROLL, { detail: 'Motivo' }, conflict);
          await answer(page, URL, null, { status, statusText: 'Error' });

          expect(page.cards()).toHaveLength(0);
          expect(dialog(page).open).toBe(false);
          expect(document.activeElement).toBe(page.byId('calendar-title')[0]);
          expect(toasts()).toMatchObject([{ kind: 'error', message: 'Motivo' }]);
        },
      );

      it('si pierde el acceso con un diálogo sin intentos, lo cierra sin avisos', async () => {
        const page = await render([multi, { ...enrolled, id: 8 }]);
        await page.openCancel();
        await page.confirmCancel();
        await page.click(enrollAction(page, 7)!);
        await answer(page, `${URL}/8/enrollments/me`, { detail: 'Motivo' }, conflict);
        const before = toasts().length;
        await answer(page, URL, null, { status: 401, statusText: 'Error' });

        expect(dialog(page).open).toBe(false);
        expect(toasts()).toHaveLength(before);
      });

      it('al cambiar de cuenta cierra el diálogo y no lo recupera con la lista siguiente', async () => {
        const page = await render([multi]);
        await submit(page);
        await answer(page, ENROLL, { detail: 'Motivo de la primera' }, conflict);
        await answer(page, URL, null, { status: 503, statusText: 'Error' });

        TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
          id: 3,
          personId: 3,
          username: 'otra',
          email: 'otra@example.test',
          roles: ['LEADER'],
          displayName: 'Otra Persona',
        });
        await page.fixture.whenStable();
        expect(dialog(page).open).toBe(false);
        await answer(page, URL, [multi]);

        expect(dialog(page).open).toBe(false);
        expect(toasts()).toHaveLength(0);
        await page.click(enrollAction(page, 7)!);
        expect(inDialog(page, 'enroll-reason')).toBeNull();
        expect(confirmButton(page).disabled).toBe(false);
      });

      it('salir y volver conserva la inscripción en curso y la refleja una vez', async () => {
        const first = await render([multi]);
        await submit(first);
        await first.click(confirmButton(first));
        const request = http.expectOne(ENROLL);
        first.fixture.destroy();
        expect(request.cancelled).toBe(false);

        const page = await render([multi]);
        expect(enrollAction(page, 7)!.disabled).toBe(true);
        await page.click(enrollAction(page, 7)!);
        expect(dialog(page).open).toBe(false);

        request.flush({ enrollmentId: 1, session: enrolled });
        await page.fixture.whenStable();
        expect(stateOf(page, 7)).toBe('enrolled');
        expect(toasts()).toMatchObject([{ kind: 'success' }]);
      });

      it('un conflicto tras salir y volver actualiza la vista actual y comunica el motivo', async () => {
        const first = await render([multi]);
        await submit(first);
        const request = http.expectOne(ENROLL);
        first.fixture.destroy();
        const page = await render([multi]);

        request.flush({ detail: 'Motivo' }, conflict);
        await answer(page, URL, [{ ...multi, isEnrollmentOpen: false }]);

        expect(stateOf(page, 7)).toBe('closed');
        expect(toasts()).toMatchObject([{ kind: 'error', message: 'Motivo' }]);
      });

      it.each([
        { status: 201, body: { enrollmentId: 1, session: enrolled } },
        { status: 409, body: { detail: 'Motivo' } },
      ])('con otra cuenta descarta la respuesta $status de la anterior', async ({ status, body }) => {
        const first = await render([multi]);
        await submit(first);
        const request = http.expectOne(ENROLL);
        first.fixture.destroy();

        const auth = TestBed.inject(AuthSessionService);
        auth.clearSession();
        auth.applyAuthenticatedProfile({
          id: 3,
          personId: 3,
          username: 'otra',
          email: 'otra@example.test',
          roles: ['LEADER'],
          displayName: 'Otra Persona',
        });
        const page = await render([multi], false);
        expect(enrollAction(page, 7)!.disabled).toBe(false);

        request.flush(body, { status, statusText: 'Respuesta' });
        await page.fixture.whenStable();
        expect(stateOf(page, 7)).toBe('open');
        expect(toasts()).toHaveLength(0);
      });
    });
  });
});
