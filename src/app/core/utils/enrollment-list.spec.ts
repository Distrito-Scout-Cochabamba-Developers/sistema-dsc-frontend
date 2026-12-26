import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';

import { AuthSessionService } from '@core/services/auth-session.service';
import { OwnEnrollmentService } from '@core/services/own-enrollment.service';

import { type EnrollmentList, enrollmentList } from './enrollment-list';

interface Item {
  readonly id: number;
  readonly state: string;
}

describe('enrollmentList', () => {
  let reads: Subject<readonly Item[]>[];
  let list: EnrollmentList<Item>;
  let http: HttpTestingController;

  const signIn = (id: number) =>
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id,
      personId: id,
      username: `persona${id}`,
      email: `persona${id}@example.test`,
      roles: [],
      displayName: `Persona ${id}`,
    });
  const failure = (status: number) => new HttpErrorResponse({ status });
  const enroll = (id: number) => {
    TestBed.inject(OwnEnrollmentService).enroll(id);
    return http.expectOne(`/api/v1/calendar/sessions/${id}/enrollments`);
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    signIn(1);
    reads = [];
    list = TestBed.runInInjectionContext(() =>
      enrollmentList<Item>({
        read: () => {
          const read = new Subject<readonly Item[]>();
          reads.push(read);
          return read;
        },
      }),
    );
    TestBed.tick();
  });

  it('un alta confirmada durante la primera lectura obliga a leer de nuevo', () => {
    enroll(1).flush({ session: { id: 1, state: 'inscrita' } });
    expect(reads).toHaveLength(2);

    reads[0]!.next([{ id: 1, state: 'anterior' }]);
    expect(list.loading()).toBe(true);
    reads[1]!.next([{ id: 1, state: 'inscrita' }]);
    expect(list.sessions()).toEqual([{ id: 1, state: 'inscrita' }]);
  });

  it('un alta confirmada sin lecturas en curso no pide otra', () => {
    reads[0]!.next([
      { id: 1, state: 'abierta' },
      { id: 2, state: 'abierta' },
    ]);
    enroll(2).flush({ session: { id: 2, state: 'inscrita' } });

    expect(reads).toHaveLength(1);
    expect(list.sessions()!.map(({ state }) => state)).toEqual(['abierta', 'inscrita']);
  });

  it.each([0, 400, 404, 429, 500])('si la lectura falla con %i conserva los datos', (status) => {
    reads[0]!.next([{ id: 1, state: 'abierta' }]);
    list.refresh();
    reads[1]!.error(failure(status));

    expect(list.outdated()).toBe(true);
    expect(list.sessions()).toHaveLength(1);
    expect(list.error()).toBeUndefined();
  });

  it.each([401, 403])('si la lectura falla con %i retira los datos', (status) => {
    reads[0]!.next([{ id: 1, state: 'abierta' }]);
    list.refresh();
    reads[1]!.error(failure(0));
    list.refresh();
    reads[2]!.error(failure(status));

    expect(list.sessions()).toBeUndefined();
    expect(list.error()).toBeInstanceOf(HttpErrorResponse);
    expect(list.outdated()).toBe(false);
  });

  it.each([0, 409, 500])('una escritura que termina con %i se bloquea hasta leer de nuevo', (status) => {
    reads[0]!.next([{ id: 1, state: 'abierta' }]);
    const request = enroll(1);
    if (status === 0) {
      request.error(new ProgressEvent('error'));
    } else {
      request.flush(null, { status, statusText: 'Error' });
    }
    expect(reads).toHaveLength(2);
    expect([...list.blocked()]).toEqual([1]);

    reads[1]!.error(failure(500));
    expect([...list.blocked()]).toEqual([1]);

    list.refresh();
    reads[2]!.next([{ id: 1, state: 'abierta' }]);
    expect(list.blocked().size).toBe(0);
  });

  it.each([400, 401, 403, 404])('un alta rechazada con %i no pide otra lectura', (status) => {
    reads[0]!.next([{ id: 1, state: 'abierta' }]);
    enroll(1).flush(null, { status, statusText: 'Error' });

    expect(reads).toHaveLength(1);
    expect(list.blocked().size).toBe(0);
  });

  it('sin datos previos informa el fallo y permite recuperarse', () => {
    reads[0]!.error(failure(500));
    expect(list.error()).toBeDefined();

    list.refresh();
    reads[1]!.next([]);
    expect(list.error()).toBeUndefined();
    expect(list.sessions()).toEqual([]);
  });

  it('al cambiar de cuenta descarta la lista y la lectura de la anterior', () => {
    reads[0]!.next([{ id: 1, state: 'de la primera' }]);
    list.refresh();
    signIn(2);
    TestBed.tick();

    expect(list.sessions()).toBeUndefined();
    reads[1]!.next([{ id: 1, state: 'de la primera' }]);
    expect(list.sessions()).toBeUndefined();
    reads[2]!.next([{ id: 1, state: 'de la segunda' }]);
    expect(list.sessions()).toEqual([{ id: 1, state: 'de la segunda' }]);
  });
});
