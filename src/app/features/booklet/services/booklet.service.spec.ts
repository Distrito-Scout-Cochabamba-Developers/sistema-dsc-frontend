import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';

import {
  AdvisorNotEligibleError,
  AdvisoryNotFoundError,
  BookletAlreadyActiveError,
  BookletForbiddenError,
  BookletLevelCompletedError,
  BookletNotFoundError,
  BookletStartBlockedError,
  LevelConfirmationNotPendingError,
  SelfAdvisoryError,
  ThirdSubmissionRequiredError,
  bookletErrorMessage,
  isBookletConflictError,
  isBookletForbiddenError,
} from '../booklet.errors';
import {
  ACCEPTED_ADVISORY,
  BOOKLET_DETAIL,
  NEW_BOOKLET,
  PENDING_LEVEL_CONFIRMATIONS,
  REJECTED_ADVISORY,
  REQUESTED_ADVISORY,
  TERMINATED_ADVISORY,
  TRACKING_RESPONSE,
} from '../booklet.fixtures';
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
    ['urn:dsc:advisory:advisor-not-eligible', 400, AdvisorNotEligibleError],
    ['urn:dsc:advisory:not-found', 404, AdvisoryNotFoundError],
    ['urn:dsc:booklet:not-found', 404, BookletNotFoundError],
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

  it('elige otro asesor para un cuadernillo existente', () => {
    const result = capture(service.chooseAdvisor(5, 11));
    const request = http.expectOne({ method: 'POST', url: '/api/v1/booklets/5/advisories' });
    expect(request.request.body).toEqual({ advisorPersonId: 11 });
    request.flush(REQUESTED_ADVISORY, { status: 201, statusText: 'Created' });

    expect(result.value).toEqual(REQUESTED_ADVISORY);
  });

  it('obtiene las solicitudes y asesorías del asesor autenticado', () => {
    const advisories = [REQUESTED_ADVISORY, ACCEPTED_ADVISORY];
    const result = capture(service.getMyAdvisories());
    http.expectOne({ method: 'GET', url: '/api/v1/me/advisories' }).flush(advisories);

    expect(result.value).toEqual(advisories);
  });

  it('acepta y rechaza una solicitud de asesoría', () => {
    const accepted = capture(service.acceptAdvisory(90));
    const acceptReq = http.expectOne({ method: 'POST', url: '/api/v1/advisories/90/accept' });
    expect(acceptReq.request.body).toEqual({});
    acceptReq.flush(ACCEPTED_ADVISORY);
    expect(accepted.value).toEqual(ACCEPTED_ADVISORY);

    const rejected = capture(service.rejectAdvisory(91));
    const rejectReq = http.expectOne({ method: 'POST', url: '/api/v1/advisories/91/reject' });
    expect(rejectReq.request.body).toEqual({});
    rejectReq.flush(REJECTED_ADVISORY);
    expect(rejected.value).toEqual(REJECTED_ADVISORY);
  });

  it('termina un vínculo con motivo opcional', () => {
    const withReason = capture(service.terminateAdvisory(92, '  Cambio de disponibilidad  '));
    const reqWithReason = http.expectOne({
      method: 'POST',
      url: '/api/v1/advisories/92/terminate',
    });
    expect(reqWithReason.request.body).toEqual({ reason: 'Cambio de disponibilidad' });
    reqWithReason.flush(TERMINATED_ADVISORY);
    expect(withReason.value).toEqual(TERMINATED_ADVISORY);

    const withoutReason = capture(service.terminateAdvisory(92, '   '));
    const reqWithoutReason = http.expectOne({
      method: 'POST',
      url: '/api/v1/advisories/92/terminate',
    });
    expect(reqWithoutReason.request.body).toEqual({});
    reqWithoutReason.flush(TERMINATED_ADVISORY);
    expect(withoutReason.value).toEqual(TERMINATED_ADVISORY);
  });

  it('consulta los vínculos de supervisión con o sin filtro de cuadernillo', () => {
    const allResult = capture(service.getAdvisories());
    const allReq = http.expectOne((req) => req.url === '/api/v1/advisories');
    expect(allReq.request.params.has('bookletId')).toBe(false);
    allReq.flush([TERMINATED_ADVISORY]);
    expect(allResult.value).toEqual([TERMINATED_ADVISORY]);

    const filteredResult = capture(service.getAdvisories(5));
    const filteredReq = http.expectOne((req) => req.url === '/api/v1/advisories');
    expect(filteredReq.request.params.get('bookletId')).toBe('5');
    filteredReq.flush([TERMINATED_ADVISORY]);
    expect(filteredResult.value).toEqual([TERMINATED_ADVISORY]);
  });

  it('reconoce errores de conflicto (409) y autorización (403)', () => {
    const conflict = capture(service.acceptAdvisory(90));
    http
      .expectOne('/api/v1/advisories/90/accept')
      .flush({ detail: 'Ya respondida.' }, { status: 409, statusText: 'Conflict' });
    expect(isBookletConflictError(conflict.error)).toBe(true);
    expect(isBookletForbiddenError(conflict.error)).toBe(false);

    const forbidden = capture(service.acceptAdvisory(90));
    http
      .expectOne('/api/v1/advisories/90/accept')
      .flush({ type: 'urn:dsc:authorization:forbidden' }, { status: 403, statusText: 'Forbidden' });
    expect(isBookletForbiddenError(forbidden.error)).toBe(true);
    expect(isBookletConflictError(forbidden.error)).toBe(false);
  });

  it('consulta el panel de seguimiento enviando solo los filtros no vacíos', () => {
    const emptyResult = capture(service.getTracking());
    const emptyReq = http.expectOne((req) => req.url === '/api/v1/booklets/tracking');
    expect(emptyReq.request.params.keys()).toEqual([]);
    emptyReq.flush(TRACKING_RESPONSE);
    expect(emptyResult.value).toEqual(TRACKING_RESPONSE);

    const filteredResult = capture(
      service.getTracking({
        status: 'IN_PROGRESS',
        levelCode: 'IM III',
        branchCode: 'ROVERS',
        scoutGroupId: 12,
        advisorPersonId: 15,
        reviewerPersonId: '',
        alert: 'REVIEW_OVERDUE',
      }),
    );
    const filteredReq = http.expectOne((req) => req.url === '/api/v1/booklets/tracking');
    expect(filteredReq.request.params.get('status')).toBe('IN_PROGRESS');
    expect(filteredReq.request.params.get('levelCode')).toBe('IM III');
    expect(filteredReq.request.params.get('branchCode')).toBe('ROVERS');
    expect(filteredReq.request.params.get('scoutGroupId')).toBe('12');
    expect(filteredReq.request.params.get('advisorPersonId')).toBe('15');
    expect(filteredReq.request.params.has('reviewerPersonId')).toBe(false);
    expect(filteredReq.request.params.get('alert')).toBe('REVIEW_OVERDUE');
    filteredReq.flush(TRACKING_RESPONSE);
    expect(filteredResult.value).toEqual(TRACKING_RESPONSE);
  });

  it('obtiene el detalle completo de un cuadernillo y traduce errores de dominio', () => {
    const result = capture(service.getBookletDetail(5));
    http.expectOne({ method: 'GET', url: '/api/v1/booklets/5/detail' }).flush(BOOKLET_DETAIL);
    expect(result.value).toEqual(BOOKLET_DETAIL);

    const missing = capture(service.getBookletDetail(999));
    http
      .expectOne({ method: 'GET', url: '/api/v1/booklets/999/detail' })
      .flush({ type: 'urn:dsc:booklet:not-found' }, { status: 404, statusText: 'Not Found' });
    expect(missing.error).toBeInstanceOf(BookletNotFoundError);
  });

  it('lista pendientes de confirmación y confirma niveles por lotes', () => {
    const pending = capture(service.getPendingLevelConfirmations());
    http
      .expectOne({ method: 'GET', url: '/api/v1/level-confirmations/pending' })
      .flush(PENDING_LEVEL_CONFIRMATIONS);
    expect(pending.value).toEqual(PENDING_LEVEL_CONFIRMATIONS);

    const batch = capture(
      service.confirmLevels({
        decisions: [
          { bookletId: 101, decision: 'CONFIRM' },
          { bookletId: 102, decision: 'NOT_YET' },
        ],
      }),
    );
    const req = http.expectOne({ method: 'POST', url: '/api/v1/level-confirmations' });
    expect(req.request.body).toEqual({
      decisions: [
        { bookletId: 101, decision: 'CONFIRM' },
        { bookletId: 102, decision: 'NOT_YET' },
      ],
    });
    req.flush({ confirmedBookletIds: [101], pendingBookletIds: [102] });
    expect(batch.value).toEqual({ confirmedBookletIds: [101], pendingBookletIds: [102] });
  });

  it('traduce urn:dsc:level-confirmation:not-pending a LevelConfirmationNotPendingError', () => {
    const result = capture(
      service.confirmLevels({
        decisions: [{ bookletId: 101, decision: 'CONFIRM' }],
      }),
    );
    http
      .expectOne({ method: 'POST', url: '/api/v1/level-confirmations' })
      .flush(
        { type: 'urn:dsc:level-confirmation:not-pending' },
        { status: 409, statusText: 'Conflict' },
      );

    expect(result.error).toBeInstanceOf(LevelConfirmationNotPendingError);
    expect(isBookletConflictError(result.error)).toBe(true);
  });
});
