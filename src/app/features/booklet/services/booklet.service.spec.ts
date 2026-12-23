import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';

import {
  BookletAlreadyActiveError,
  BookletForbiddenError,
  BookletLevelCompletedError,
  BookletStartBlockedError,
  SelfAdvisoryError,
  ThirdSubmissionRequiredError,
  bookletErrorMessage,
} from '../booklet.errors';
import { NEW_BOOKLET } from '../booklet.fixtures';
import type { MyBookletsDto, TrainingAdvisorDto } from '../booklet.models';
import { BookletService } from './booklet.service';

const MINE_URL = '/api/v1/me/booklets';
const ADVISORS_URL = '/api/v1/training-advisors';

/** Suscribe y devuelve lo que llega, valor o error. */
function capture<T>(source: Observable<T>): { value?: T; error?: unknown } {
  const result: { value?: T; error?: unknown } = {};
  source.subscribe({
    next: (value) => (result.value = value),
    error: (error: unknown) => (result.error = error),
  });
  return result;
}

describe('BookletService', () => {
  let service: BookletService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BookletService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('obtiene los cuadernillos propios', () => {
    const response: MyBookletsDto = {
      start: { canStart: false, blockedReason: 'THIRD_SUBMISSION_REQUIRED' },
      booklets: [NEW_BOOKLET],
    };
    const result = capture(service.getMyBooklets());
    http.expectOne({ method: 'GET', url: MINE_URL }).flush(response);

    expect(result.value).toEqual(response);
  });

  it('obtiene un cuadernillo por identificador', () => {
    const result = capture(service.getBooklet(5));
    http.expectOne({ method: 'GET', url: '/api/v1/booklets/5' }).flush(NEW_BOOKLET);

    expect(result.value).toEqual(NEW_BOOKLET);
  });

  it('busca asesores sin espacios en los extremos y omite la búsqueda vacía', () => {
    const advisors: TrainingAdvisorDto[] = [{ personId: 7, fullName: 'Luis Paz' }];
    const result = capture(service.searchAdvisors('  Luis '));
    const filtered = http.expectOne((req) => req.url === ADVISORS_URL);
    expect(filtered.request.params.get('search')).toBe('Luis');
    filtered.flush(advisors);
    expect(result.value).toEqual(advisors);

    capture(service.searchAdvisors(' '));
    const all = http.expectOne((req) => req.url === ADVISORS_URL);
    expect(all.request.params.has('search')).toBe(false);
    all.flush([]);
  });

  it('inicia el cuadernillo enviando solo el asesor', () => {
    const result = capture(service.startBooklet(7));
    const request = http.expectOne({ method: 'POST', url: MINE_URL });
    expect(request.request.body).toEqual({ advisorPersonId: 7 });
    request.flush(NEW_BOOKLET, { status: 201, statusText: 'Created' });

    expect(result.value).toEqual(NEW_BOOKLET);
  });

  it.each([
    ['urn:dsc:booklet:level-completed', 409, BookletLevelCompletedError],
    ['urn:dsc:booklet:third-submission-required', 409, ThirdSubmissionRequiredError],
    ['urn:dsc:booklet:already-active', 409, BookletAlreadyActiveError],
    ['urn:dsc:advisory:self-not-allowed', 400, SelfAdvisoryError],
    ['urn:dsc:authorization:forbidden', 403, BookletForbiddenError],
  ])('traduce %s a su error de dominio', (type, status, expected) => {
    const result = capture(service.startBooklet(7));
    http.expectOne(MINE_URL).flush({ type }, { status, statusText: 'Error' });

    expect(result.error).toBeInstanceOf(expected);
    expect(result.error instanceof BookletStartBlockedError).toBe(status === 409);
  });

  it('conserva el error HTTP desconocido y usa su detalle como mensaje', () => {
    const detail = 'Ya no es elegible.';
    const result = capture(service.startBooklet(7));
    http.expectOne(MINE_URL).flush({ detail }, { status: 400, statusText: 'Bad Request' });

    expect(result.error).toBeInstanceOf(HttpErrorResponse);
    expect(bookletErrorMessage(result.error, 'otro')).toBe(detail);
    expect(bookletErrorMessage(new Error('x', { cause: result.error }), 'otro')).toBe(detail);
  });
});
