import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';
import { AUTH_TOKEN_STORAGE_KEY } from '@core/utils/auth-token.storage';

import type { AttendanceSessionDto } from './attendance-list.models';
import { AttendanceSessionsPage } from './attendance-sessions-page';

const SESSIONS_URL = '/api/v1/attendance-lists/sessions';

const pending: AttendanceSessionDto = {
  scheduleId: 88,
  programmingId: 15,
  moduleName: 'Módulo 3 - Programa de jóvenes',
  partNumber: 2,
  sessionDate: '2026-12-03',
  startTime: '09:00',
  endTime: '12:00',
  cancelled: false,
  isRecorded: false,
  canRecord: true,
  recordingBlock: null,
};

const recorded: AttendanceSessionDto = {
  ...pending,
  scheduleId: 87,
  partNumber: 1,
  isRecorded: true,
  canRecord: false,
};
const cancelled: AttendanceSessionDto = { ...pending, scheduleId: 89, cancelled: true, canRecord: false, recordingBlock: 'CANCELLED' };
const upcoming: AttendanceSessionDto = { ...pending, scheduleId: 90, canRecord: false, recordingBlock: 'NOT_STARTED' };
const closed: AttendanceSessionDto = { ...pending, scheduleId: 91, canRecord: false, recordingBlock: 'CLOSED' };

describe('AttendanceSessionsPage', () => {
  let fixture: ComponentFixture<AttendanceSessionsPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  function signIn(roles: string[]): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'disertante',
      email: 'disertante@example.test',
      roles,
      displayName: 'disertante',
    });
  }

  beforeEach(() => {
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(AUTH_TOKEN_STORAGE_KEY);
    TestBed.configureTestingModule({
      imports: [AttendanceSessionsPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function render(): void {
    fixture = TestBed.createComponent(AttendanceSessionsPage);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  async function load(sessions: AttendanceSessionDto[]): Promise<void> {
    render();
    http.expectOne((request) => request.url === SESSIONS_URL).flush(sessions);
    await fixture.whenStable();
  }

  function sessionLinks(): HTMLAnchorElement[] {
    return Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-testid="attendance-session"]'));
  }

  it('el Disertante pide solo sus sesiones', () => {
    signIn([]);
    render();

    const request = http.expectOne((r) => r.url === SESSIONS_URL);
    expect(request.request.params.get('scope')).toBe('mine');
    request.flush([]);
  });

  it('la Secretaría Distrital y el Coordinador de Adultos piden todas las sesiones', () => {
    signIn(['ADULT_RESOURCES_COORDINATOR']);
    render();

    const request = http.expectOne((r) => r.url === SESSIONS_URL);
    expect(request.request.params.get('scope')).toBe('all');
    request.flush([]);
  });

  it('enlaza cada sesión con su lista y marca su estado', async () => {
    signIn([]);
    await load([pending, recorded, cancelled, upcoming, closed]);

    expect(sessionLinks().map((link) => link.getAttribute('href'))).toEqual([
      '/formacion/asistencia/88',
      '/formacion/asistencia/87',
      '/formacion/asistencia/89',
      '/formacion/asistencia/90',
      '/formacion/asistencia/91',
    ]);
    expect(sessionLinks().map((link) => link.getAttribute('data-status'))).toEqual([
      'pending',
      'recorded',
      'cancelled',
      'upcoming',
      'closed',
    ]);
    expect(sessionLinks()[0]!.textContent).toContain(pending.moduleName);
    expect(sessionLinks()[0]!.textContent).toContain('03/12/26');
  });

  it('sin sesiones muestra el estado vacío', async () => {
    signIn([]);
    await load([]);

    expect(root.querySelector('[data-testid="empty-state"]')).not.toBeNull();
    expect(sessionLinks()).toHaveLength(0);
  });

  it('muestra el error de carga', async () => {
    signIn([]);
    render();
    http
      .expectOne((r) => r.url === SESSIONS_URL)
      .flush({ title: 'Error' }, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(root.querySelector('[data-testid="state-card"]')?.getAttribute('role')).toBe('alert');
  });

  it('muestra un marcador de carga mientras llegan las sesiones', () => {
    signIn([]);
    render();

    expect(root.querySelector('[data-testid="skeleton"]')).not.toBeNull();
    http.expectOne((r) => r.url === SESSIONS_URL).flush([]);
  });
});
