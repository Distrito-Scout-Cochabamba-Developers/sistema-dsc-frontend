import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';

import { TRAINING_CALENDAR_API_ENABLED } from './services/training-calendar';
import { TrainingCalendarPage } from './training-calendar-page';
import type { CalendarSessionApiDto } from './training-calendar.models';

describe('TrainingCalendarPage', () => {
  function textOf(fixture: { nativeElement: HTMLElement }): string {
    return fixture.nativeElement.textContent ?? '';
  }

  describe('fixtures (API aún no publicada)', () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [TrainingCalendarPage],
        providers: [
          provideRouter([]),
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: TRAINING_CALENDAR_API_ENABLED, useValue: false },
        ],
      }).compileComponents();
    });

    it('muestra el mes, la lista de próximos y el aviso de demostración', () => {
      const fixture = TestBed.createComponent(TrainingCalendarPage);
      fixture.detectChanges();

      const text = textOf(fixture);
      expect(text).toContain('Calendario de módulos');
      expect(text).toContain('Módulos próximos');
      expect(text).toContain('demostración');
      expect(text).toContain('Módulo de Liderazgo y Servicio');
      expect(text).toContain('Mes');
      expect(text).toContain('Lista');
    });

    it('el diálogo toma su nombre accesible del título', () => {
      const fixture = TestBed.createComponent(TrainingCalendarPage);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const dialog = root.querySelector('dialog')!;
      const titleId = dialog.getAttribute('aria-labelledby');
      expect(titleId).toBeTruthy();
      expect(root.querySelector(`#${titleId}`)?.textContent).toContain('Confirmar inscripción');
    });

    it('en pantallas pequeñas arranca en la vista Lista', () => {
      const original = globalThis.matchMedia;
      globalThis.matchMedia = ((query: string) => ({ matches: true, media: query })) as typeof matchMedia;
      try {
        const fixture = TestBed.createComponent(TrainingCalendarPage);
        fixture.detectChanges();
        const pressed = (fixture.nativeElement as HTMLElement).querySelector('button[aria-pressed="true"]');
        expect(pressed?.textContent).toContain('Lista');
      } finally {
        globalThis.matchMedia = original;
      }
    });

    it('abre el modal al pulsar Inscribirme y pide login si no hay sesión', () => {
      const fixture = TestBed.createComponent(TrainingCalendarPage);
      fixture.detectChanges();

      const buttons = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
      ] as HTMLButtonElement[];
      buttons.find((button) => button.textContent?.includes('Inscribirme'))?.click();
      fixture.detectChanges();

      const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog');
      expect(dialog?.textContent).toContain('Confirmar inscripción');
      expect(dialog?.textContent).toContain('Iniciar sesión');
    });

    it('marca la tarjeta como Inscrito tras confirmar con sesión activa', () => {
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

      const buttons = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
      ] as HTMLButtonElement[];
      buttons.find((button) => button.textContent?.includes('Inscribirme'))?.click();
      fixture.detectChanges();

      const confirm = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
      ].find((button) => button.textContent?.includes('Confirmar inscripción')) as
        | HTMLButtonElement
        | undefined;
      confirm?.click();
      fixture.detectChanges();

      expect(textOf(fixture)).toContain('Inscrito');
      expect(textOf(fixture)).toContain('Ya estás inscrito');
    });
  });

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
          { provide: TRAINING_CALENDAR_API_ENABLED, useValue: true },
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

    it('ante 409 marca cupo lleno y muestra el detalle', () => {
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

      const enroll = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
      ].find((button) => button.textContent?.includes('Inscribirme')) as HTMLButtonElement;
      enroll.click();
      fixture.detectChanges();

      const confirm = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
      ].find((button) => button.textContent?.includes('Confirmar inscripción')) as HTMLButtonElement;
      confirm.click();

      http.expectOne('/api/v1/calendar/sessions/42/enrollments').flush(
        { title: 'Conflict', status: 409, detail: 'El cupo de esta sesión se agotó.' },
        { status: 409, statusText: 'Conflict' },
      );
      fixture.detectChanges();

      const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog');
      expect(dialog?.textContent).toContain('El cupo de esta sesión se agotó.');
      expect(textOf(fixture)).toContain('Cupo lleno');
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

    it('muestra lugar y cupos finitos o "Sin cupo límite" en las tarjetas del calendario', () => {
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
      expect(text).toContain('1 de 10 cupos');
      expect(text).toContain('https://meet.google.com/scout-cbba');
      expect(text).toContain('Sin cupo límite');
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

        dayBtn!.click();
        fixture.detectChanges();

        const cards = [...root.querySelectorAll('app-training-calendar-session-card')];
        expect(cards).toHaveLength(1);
        expect(cards[0]?.textContent).toContain('Módulo Cancelado E2E');
        expect(cards[0]?.textContent).toContain('Cancelado');
      } finally {
        globalThis.matchMedia = originalMatchMedia;
      }
    });
  });
});
