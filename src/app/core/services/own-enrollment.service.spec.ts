import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthSessionService } from './auth-session.service';
import { type EnrollmentOutcome, OwnEnrollmentService } from './own-enrollment.service';

describe('OwnEnrollmentService', () => {
  const URL = '/api/v1/calendar/sessions/7/enrollments';
  let http: HttpTestingController;
  let service: OwnEnrollmentService;
  let seen: EnrollmentOutcome<{ id: number }>[];

  const signIn = (id: number) =>
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id,
      personId: id,
      username: `persona${id}`,
      email: `persona${id}@example.test`,
      roles: [],
      displayName: `Persona ${id}`,
    });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(OwnEnrollmentService);
    seen = [];
    service.outcomes<{ id: number }>().subscribe((outcome) => seen.push(outcome));
    signIn(1);
  });

  afterEach(() => http.verify());

  it('envía una sola escritura por programación y la libera al terminar', () => {
    service.enroll(7);
    service.enroll(7);
    service.cancel(7);
    expect([...service.pending()]).toEqual([7]);

    http.expectOne({ method: 'POST', url: URL }).flush({ enrollmentId: 1, session: { id: 7 } });
    expect(service.pending().size).toBe(0);
    expect(seen).toEqual([
      { action: 'enroll', sessionId: 7, result: 'confirmed', session: { id: 7 } },
    ]);
  });

  it.each([
    { action: 'enroll', status: 409, result: 'conflict' },
    { action: 'enroll', status: 404, result: 'failed' },
    { action: 'enroll', status: 401, result: 'failed' },
    { action: 'enroll', status: 500, result: 'unknown' },
    { action: 'enroll', status: 0, result: 'unknown' },
    { action: 'cancel', status: 409, result: 'conflict' },
    { action: 'cancel', status: 404, result: 'conflict' },
    { action: 'cancel', status: 403, result: 'failed' },
    { action: 'cancel', status: 503, result: 'unknown' },
    { action: 'cancel', status: 0, result: 'unknown' },
  ] as const)('$action con $status termina en $result y se libera', ({ action, status, result }) => {
    service[action](7);
    const request = http.expectOne(action === 'enroll' ? URL : `${URL}/me`);
    if (status === 0) {
      request.error(new ProgressEvent('error'));
    } else {
      request.flush(null, { status, statusText: 'Error' });
    }

    expect(service.pending().size).toBe(0);
    expect(seen).toMatchObject([{ action, sessionId: 7, result }]);
  });

  it('una respuesta correcta que no se puede leer deja el resultado sin confirmar', () => {
    service.enroll(7);
    http.expectOne(URL).flush(null);

    expect(service.pending().size).toBe(0);
    expect(seen).toMatchObject([{ sessionId: 7, result: 'unknown' }]);
  });

  it('una cuenta no ve ni recibe las escrituras de otra', () => {
    service.enroll(7);
    const first = http.expectOne(URL);
    signIn(2);
    expect(service.pending().size).toBe(0);
    service.enroll(7);
    const second = http.expectOne(URL);

    first.flush({ enrollmentId: 1, session: { id: 7 } });
    expect(seen).toEqual([]);
    expect([...service.pending()]).toEqual([7]);

    second.flush(null, { status: 409, statusText: 'Conflict' });
    expect(seen).toMatchObject([{ result: 'conflict' }]);
  });

  it('al volver a la misma cuenta la escritura sigue en curso y su resultado llega', () => {
    service.enroll(7);
    TestBed.inject(AuthSessionService).clearSession();
    signIn(1);

    expect([...service.pending()]).toEqual([7]);
    http.expectOne(URL).flush({ enrollmentId: 1, session: { id: 7 } });
    expect(seen).toHaveLength(1);
  });
});
