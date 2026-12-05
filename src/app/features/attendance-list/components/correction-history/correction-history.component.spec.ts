import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { AuthRoleCode } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { apiUrl } from '@core/utils/api-url.utils';
import { AUTH_TOKEN_STORAGE_KEY } from '@core/utils/auth-token.storage';

import type { AttendanceCorrectionDto } from '../../attendance-list.models';
import { CorrectionHistoryComponent } from './correction-history.component';

const SCHEDULE_ID = 88;
const correctionsUrl = (scheduleId: number) =>
  apiUrl(`/api/v1/sessions/${scheduleId}/attendance-list/corrections`);

const MARKED_PRESENT: AttendanceCorrectionDto = {
  id: 5,
  enrollmentId: 42,
  attendeeFullName: 'Luis Choque',
  attendeeType: 'ROVER_WITHOUT_ACCOUNT',
  previousPresent: false,
  newPresent: true,
  reason: 'Firmó la planilla en papel',
  correctedBy: { userId: 3, personId: 7, fullName: 'María Rojas' },
  correctedAt: '2026-12-05T13:20:00Z',
};

const MARKED_ABSENT: AttendanceCorrectionDto = {
  id: 4,
  enrollmentId: 41,
  attendeeFullName: 'Ana Quispe Mamani',
  attendeeType: 'LEADER',
  previousPresent: true,
  newPresent: false,
  reason: null,
  correctedBy: { userId: 9, personId: 15, fullName: 'Carlos Vargas' },
  correctedAt: '2026-12-04T10:00:00Z',
};

describe('CorrectionHistoryComponent', () => {
  let fixture: ComponentFixture<CorrectionHistoryComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    TestBed.configureTestingModule({
      imports: [CorrectionHistoryComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  });

  function signIn(roles: AuthRoleCode[]): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 3,
      personId: 7,
      username: 'maria.rojas',
      email: 'maria.rojas@example.test',
      roles,
      displayName: 'maria.rojas',
    });
  }

  function render(scheduleId = SCHEDULE_ID): HTMLElement {
    fixture = TestBed.createComponent(CorrectionHistoryComponent);
    fixture.componentRef.setInput('scheduleId', scheduleId);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const byTestId = (root: HTMLElement, testId: string) =>
    root.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

  const items = (root: HTMLElement) =>
    Array.from(root.querySelectorAll<HTMLElement>('[data-testid="audit-timeline-item"]'));

  const itemOf = (root: HTMLElement, id: number) =>
    root.querySelector<HTMLElement>(`[data-testid="audit-timeline-item"][data-event-id="${id}"]`)!;

  const textOf = (item: HTMLElement, testId: string) =>
    item.querySelector<HTMLElement>(`[data-testid="${testId}"]`)?.textContent ?? '';

  describe('como Secretaría Distrital', () => {
    beforeEach(() => signIn(['DISTRICT_SECRETARY']));

    it('muestra cada corrección con inscrito, autor, fecha y valores Presente/Ausente', async () => {
      const root = render();
      http.expectOne(correctionsUrl(SCHEDULE_ID)).flush([MARKED_PRESENT, MARKED_ABSENT]);
      await settle();

      expect(items(root).map((item) => item.dataset['eventId'])).toEqual(['5', '4']);

      const present = itemOf(root, 5);
      expect(textOf(present, 'audit-timeline-action')).toContain('Luis Choque');
      expect(textOf(present, 'audit-timeline-actor')).toContain('María Rojas');
      expect(present.querySelector('time')?.getAttribute('datetime')).toBe(
        '2026-12-05T13:20:00.000Z',
      );
      expect(textOf(present, 'audit-timeline-before')).toContain('Ausente');
      expect(textOf(present, 'audit-timeline-after')).toContain('Presente');
      expect(textOf(present, 'audit-timeline-reason')).toContain('Firmó la planilla en papel');

      const absent = itemOf(root, 4);
      expect(textOf(absent, 'audit-timeline-before')).toContain('Presente');
      expect(textOf(absent, 'audit-timeline-after')).toContain('Ausente');
      expect(absent.querySelector('[data-testid="audit-timeline-reason"]')).toBeNull();
    });

    it('muestra el marcador de carga mientras espera la respuesta', async () => {
      const root = render();

      expect(byTestId(root, 'skeleton')?.getAttribute('role')).toBe('status');
      expect(items(root)).toHaveLength(0);

      http.expectOne(correctionsUrl(SCHEDULE_ID)).flush([MARKED_PRESENT]);
      await settle();

      expect(byTestId(root, 'skeleton')).toBeNull();
      expect(items(root)).toHaveLength(1);
    });

    it('muestra el estado vacío si la sesión no tiene correcciones', async () => {
      const root = render();
      http.expectOne(correctionsUrl(SCHEDULE_ID)).flush([]);
      await settle();

      expect(byTestId(root, 'empty-state')).not.toBeNull();
      expect(items(root)).toHaveLength(0);
      expect(byTestId(root, 'correction-history-error')).toBeNull();
    });

    it('avisa del error con role="alert" y permite reintentar', async () => {
      const root = render();
      http
        .expectOne(correctionsUrl(SCHEDULE_ID))
        .flush({ type: 'about:blank', title: 'Error' }, { status: 500, statusText: 'Server Error' });
      await settle();

      const error = byTestId(root, 'correction-history-error');
      expect(error?.getAttribute('role')).toBe('alert');
      expect(byTestId(root, 'empty-state')).toBeNull();
      expect(items(root)).toHaveLength(0);

      byTestId(root, 'correction-history-retry')!.querySelector('button')!.click();
      fixture.detectChanges();
      http.expectOne(correctionsUrl(SCHEDULE_ID)).flush([MARKED_ABSENT]);
      await settle();

      expect(byTestId(root, 'correction-history-error')).toBeNull();
      expect(items(root).map((item) => item.dataset['eventId'])).toEqual(['4']);
    });

    it('vuelve a cargar al cambiar de sesión', async () => {
      const root = render();
      http.expectOne(correctionsUrl(SCHEDULE_ID)).flush([MARKED_PRESENT]);
      await settle();

      fixture.componentRef.setInput('scheduleId', 89);
      fixture.detectChanges();
      http.expectOne(correctionsUrl(89)).flush([MARKED_ABSENT]);
      await settle();

      expect(items(root).map((item) => item.dataset['eventId'])).toEqual(['4']);
    });

    it('reload() vuelve a pedir el historial, p. ej. tras guardar una corrección', async () => {
      const root = render();
      http.expectOne(correctionsUrl(SCHEDULE_ID)).flush([MARKED_ABSENT]);
      await settle();

      fixture.componentInstance.reload();
      fixture.detectChanges();
      http.expectOne(correctionsUrl(SCHEDULE_ID)).flush([MARKED_PRESENT, MARKED_ABSENT]);
      await settle();

      expect(items(root)).toHaveLength(2);
    });
  });
  describe('autorización delegada al servidor', () => {
    const cases: { name: string; roles: AuthRoleCode[] }[] = [
      { name: 'Coordinador de Adultos en el Escultismo', roles: ['ADULT_RESOURCES_COORDINATOR'] },
      { name: 'Disertante de la sesión', roles: [] },
    ];

    for (const { name, roles } of cases) {
      it(`consulta y muestra el historial (${name})`, async () => {
        signIn(roles);
        const root = render();

        http.expectOne(correctionsUrl(SCHEDULE_ID)).flush([MARKED_PRESENT]);
        await settle();
        expect(items(root)).toHaveLength(1);
      });
    }

    it('muestra el rechazo del servidor para una sesión no autorizada', async () => {
      signIn([]);
      const root = render();
      http.expectOne(correctionsUrl(SCHEDULE_ID)).flush(
        { type: 'urn:dsc:authorization:forbidden' },
        { status: 403, statusText: 'Forbidden' },
      );
      await settle();
      expect(byTestId(root, 'correction-history-error')).not.toBeNull();
      expect(items(root)).toHaveLength(0);
    });
  });
});
