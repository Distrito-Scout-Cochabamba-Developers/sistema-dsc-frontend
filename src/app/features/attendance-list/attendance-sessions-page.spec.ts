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

  function linksIn(testId: string): (string | null)[] {
    return Array.from(
      root.querySelectorAll(`[data-testid="${testId}"] [data-testid="attendance-session"]`),
    ).map((link) => link.getAttribute('href'));
  }

  function statusFilter(): HTMLSelectElement | null {
    return root.querySelector('[data-testid="attendance-status-filter"] select');
  }

  it('enlaza cada sesión con su lista y separa las que quedan por anotar', async () => {
    signIn([]);
    await load([recorded, cancelled, pending, upcoming, closed]);

    expect(linksIn('attendance-pending')).toEqual(['/formacion/asistencia/88']);
    expect(
      sessionLinks().map((link) => [link.getAttribute('href'), link.getAttribute('data-status')]),
    ).toEqual([
      ['/formacion/asistencia/88', 'pending'],
      ['/formacion/asistencia/91', 'closed'],
      ['/formacion/asistencia/90', 'upcoming'],
      ['/formacion/asistencia/89', 'cancelled'],
      ['/formacion/asistencia/87', 'recorded'],
    ]);
    expect(sessionLinks()[0]!.textContent).toContain(pending.moduleName);
    expect(sessionLinks()[0]!.textContent).toContain('03/12/26');
  });

  it('ordena ambos grupos de la más reciente a la más antigua', async () => {
    signIn([]);
    const at = (base: AttendanceSessionDto, scheduleId: number, sessionDate: string, startTime: string) => ({
      ...base,
      scheduleId,
      sessionDate,
      startTime,
    });
    await load([
      at(pending, 1, '2026-11-30', '18:00'),
      at(pending, 2, '2026-12-03', '09:00'),
      at(pending, 3, '2026-12-03', '15:00'),
      at(recorded, 4, '2025-12-31', '09:00'),
      at(upcoming, 5, '2027-01-02', '09:00'),
      at(recorded, 6, '2026-12-01', '09:00'),
    ]);

    expect(linksIn('attendance-pending')).toEqual([3, 2, 1].map((id) => `/formacion/asistencia/${id}`));
    expect(linksIn('attendance-settled')).toEqual([5, 6, 4].map((id) => `/formacion/asistencia/${id}`));
  });

  it('el filtro acota las demás sesiones sin ocultar las que quedan por anotar', async () => {
    signIn([]);
    await load([pending, recorded, cancelled]);

    const select = statusFilter()!;
    expect(Array.from(select.options, (option) => option.value)).toEqual(['', 'recorded', 'cancelled']);

    select.value = 'recorded';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(linksIn('attendance-pending')).toEqual(['/formacion/asistencia/88']);
    expect(linksIn('attendance-settled')).toEqual(['/formacion/asistencia/87']);

    select.value = '';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(linksIn('attendance-settled')).toHaveLength(2);
  });

  it('no ofrece filtro si las demás sesiones comparten estado', async () => {
    signIn([]);
    await load([pending, recorded]);

    expect(statusFilter()).toBeNull();
  });

  it('avisa cuando no queda nada por anotar', async () => {
    signIn([]);
    await load([recorded]);

    expect(root.querySelector('[data-testid="attendance-none-pending"]')).not.toBeNull();
    expect(linksIn('attendance-settled')).toHaveLength(1);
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
