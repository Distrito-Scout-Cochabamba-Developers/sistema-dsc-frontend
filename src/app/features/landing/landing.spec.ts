import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { AuthRoleCode } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';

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
    moduleName: `Módulo ${id}`,
    startsAt: `2099-11-${day}T08:30:00-04:00`,
    endsAt: `2099-11-${day}T12:30:00-04:00`,
    location: null,
    status: 'OPEN',
    isEnrolled: false,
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
  });

  afterEach(() => http.verify());

  function signIn(...roles: AuthRoleCode[]): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'ana',
      email: 'ana@example.test',
      roles,
      displayName: 'ana',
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

  describe('sin sesión', () => {
    it('muestra las tres programaciones más cercanas, el acceso y un solo enlace al calendario', async () => {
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
      expect(sessionIds()).toEqual(['7', '2', '3']);
      expect(calendarLinks()).toHaveLength(1);
      expect(root.querySelector('a[href="/auth/login"]')).not.toBeNull();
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
      expect(byTestId('home-greeting')?.textContent).toContain('Ana Rojas');
      expect(calendarLinks()).toHaveLength(1);
      expect(stepId()).toBe('up-to-date');
      expect(byTestId('home-step-action')).toBeNull();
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

    it('pone primero los módulos en los que la persona está inscrita', async () => {
      signIn();
      render();
      await respond({ [SESSIONS]: [session(1, 25), session(2, 26, { isEnrolled: true })] });

      expect(sessionIds()).toEqual(['2', '1']);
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
      expect(byTestId('home-deadline')?.textContent).toContain('08/05/2027');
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
        expect(byTestId('home-greeting')?.textContent).toContain('ana');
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

    it.each<[AuthRoleCode, string[]]>([
      [
        'DISTRICT_SECRETARY',
        ['/secretaria/inscripciones', '/admin/modulos', '/admin/requisitos-formacion'],
      ],
      ['ADULT_RESOURCES_COORDINATOR', ['/admin/modulos', '/admin/requisitos-formacion']],
    ])('muestra a %s sus accesos de gestión', async (role, paths) => {
      signIn(role);
      render();
      await respond();

      const shown = [
        '/secretaria/inscripciones',
        '/admin/modulos',
        '/admin/requisitos-formacion',
      ].filter((path) => root.querySelector(`a[href="${path}"]`));
      expect(shown).toEqual(paths);
    });
  });
});
