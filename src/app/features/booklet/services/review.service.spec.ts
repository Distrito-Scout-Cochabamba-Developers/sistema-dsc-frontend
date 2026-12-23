import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';

import { BookletForbiddenError, BookletLeaderNotFoundError } from '../booklet.errors';
import {
  ACCEPTED_REVIEW_ASSIGNMENT,
  FIRST_SUBMISSION,
  PENDING_REVIEW_ASSIGNMENT,
  REJECTED_REVIEW_ASSIGNMENT,
} from '../booklet.fixtures';
import { ReviewService } from './review.service';

/** Suscribe y acumula los valores o el error emitidos por un Observable. */
function capture<T>(source: Observable<T>): { values: T[]; error?: unknown } {
  const result: { values: T[]; error?: unknown } = { values: [] };
  source.subscribe({
    next: (value) => result.values.push(value),
    error: (error: unknown) => (result.error = error),
  });
  return result;
}

describe('ReviewService', () => {
  let service: ReviewService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReviewService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista las asignaciones del revisor autenticado', () => {
    const result = capture(service.getMyAssignments());
    http
      .expectOne({ method: 'GET', url: '/api/v1/me/review-assignments' })
      .flush([PENDING_REVIEW_ASSIGNMENT, ACCEPTED_REVIEW_ASSIGNMENT]);

    expect(result.values).toEqual([[PENDING_REVIEW_ASSIGNMENT, ACCEPTED_REVIEW_ASSIGNMENT]]);
  });

  it('traduce errores de dominio al listar asignaciones', () => {
    const result = capture(service.getMyAssignments());
    http
      .expectOne({ method: 'GET', url: '/api/v1/me/review-assignments' })
      .flush(
        { type: 'urn:dsc:training-history:leader-not-found' },
        { status: 404, statusText: 'Not Found' },
      );

    expect(result.error).toBeInstanceOf(BookletLeaderNotFoundError);
  });

  it('acepta una asignación pendiente', () => {
    const result = capture(service.acceptAssignment(400));
    const req = http.expectOne({ method: 'POST', url: '/api/v1/review-assignments/400/accept' });
    expect(req.request.body).toEqual({});
    req.flush(ACCEPTED_REVIEW_ASSIGNMENT);

    expect(result.values).toEqual([ACCEPTED_REVIEW_ASSIGNMENT]);
  });

  it('rechaza una asignación pendiente', () => {
    const result = capture(service.rejectAssignment(400));
    const req = http.expectOne({ method: 'POST', url: '/api/v1/review-assignments/400/reject' });
    expect(req.request.body).toEqual({});
    req.flush(REJECTED_REVIEW_ASSIGNMENT);

    expect(result.values).toEqual([REJECTED_REVIEW_ASSIGNMENT]);
  });

  it('envía el resultado y las observaciones recortadas al terminar la revisión', () => {
    const result = capture(
      service.submitReview(300, {
        result: 'OBSERVED',
        observations: [
          { submissionFileId: 2, text: '  Falta la evaluación de la tercera reunión.  ' },
        ],
      }),
    );

    const req = http.expectOne({ method: 'POST', url: '/api/v1/submissions/300/review' });
    expect(req.request.body).toEqual({
      result: 'OBSERVED',
      observations: [{ submissionFileId: 2, text: 'Falta la evaluación de la tercera reunión.' }],
    });
    req.flush(FIRST_SUBMISSION);

    expect(result.values).toEqual([FIRST_SUBMISSION]);
  });

  it('traduce 403 a BookletForbiddenError al terminar una revisión sin asignación', () => {
    const result = capture(
      service.submitReview(300, { result: 'APPROVED', observations: [] }),
    );
    http
      .expectOne({ method: 'POST', url: '/api/v1/submissions/300/review' })
      .flush(
        { type: 'urn:dsc:authorization:forbidden' },
        { status: 403, statusText: 'Forbidden' },
      );

    expect(result.error).toBeInstanceOf(BookletForbiddenError);
  });
});
