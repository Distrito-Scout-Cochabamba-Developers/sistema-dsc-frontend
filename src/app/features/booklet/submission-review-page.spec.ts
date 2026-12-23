import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { NotificationToastService } from '@core/services/notification-toast.service';

import {
  ACCEPTED_REVIEW_ASSIGNMENT,
  FIRST_SUBMISSION,
  PENDING_REVIEW_ASSIGNMENT,
  REPLACED_REVIEW_ASSIGNMENT,
  SECOND_SUBMISSION,
  SUBMITTED_BOOKLET,
} from './booklet.fixtures';
import type { BookletDto, ReviewAssignmentDto, SubmissionDto } from './booklet.models';
import { REVIEWS_ROUTES } from './booklet.routes';

const ASSIGNMENTS_URL = '/api/v1/me/review-assignments';
const BOOKLET_URL = '/api/v1/booklets/5';
const SUBMISSIONS_URL = '/api/v1/booklets/5/submissions';
const FIRST_REVIEW_URL = '/api/v1/submissions/300/review';
const SECOND_REVIEW_URL = '/api/v1/submissions/301/review';

const FIRST_UNDER_REVIEW: SubmissionDto = {
  ...FIRST_SUBMISSION,
  id: 300,
  number: 1,
  version: 1,
  status: 'UNDER_REVIEW',
  review: null,
  files: [
    { id: 1, fileId: 501, kind: 'BOOKLET', name: 'cuadernillo.pdf', sizeBytes: 2_097_152 },
    { id: 2, fileId: 502, kind: 'PROGRAM_CYCLE', name: 'ciclo.xlsx', sizeBytes: 40_960 },
  ],
};

const SECOND_UNDER_REVIEW: SubmissionDto = {
  ...SECOND_SUBMISSION,
  id: 301,
  number: 2,
  version: 1,
  status: 'UNDER_REVIEW',
  review: null,
  files: [
    { id: 10, fileId: 601, kind: 'BOOKLET', name: 'cuadernillo-2.pdf', sizeBytes: 1_500_000 },
    { id: 11, fileId: 602, kind: 'PROGRAM_CYCLE', name: 'ciclo-2.xlsx', sizeBytes: 50_000 },
    { id: 12, fileId: 603, kind: 'ATTACHMENT', name: 'anexo.docx', sizeBytes: 25_000 },
  ],
};

const BOOKLET_FIRST_REVIEWING: BookletDto = {
  ...SUBMITTED_BOOKLET,
  submissions: [{ number: 1, version: 1, status: 'UNDER_REVIEW' }],
};

const BOOKLET_SECOND_REVIEWING: BookletDto = {
  ...SUBMITTED_BOOKLET,
  submissions: [
    { number: 1, version: 1, status: 'OBSERVED' },
    { number: 2, version: 1, status: 'UNDER_REVIEW' },
  ],
};

const SECOND_ASSIGNMENT: ReviewAssignmentDto = {
  ...ACCEPTED_REVIEW_ASSIGNMENT,
  pendingSubmissionId: 301,
};

/** Página destino para probar el aviso al salir con observaciones sin guardar. */
@Component({ template: '<p data-testid="other-page">Otra pantalla</p>' })
class OtherPage {}

/** jsdom no implementa `showModal()` ni `close()`. */
function polyfillDialog(): void {
  const proto = HTMLDialogElement.prototype;
  proto.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  proto.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

describe('SubmissionReviewPage', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeAll(polyfillDialog);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: 'formacion/revisiones', children: REVIEWS_ROUTES },
            { path: 'otra', component: OtherPage },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function settle(): Promise<void> {
    harness.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  }

  async function open(url = '/formacion/revisiones/300'): Promise<void> {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    root = harness.routeNativeElement!.parentElement!;
    await settle();
  }

  async function loadReview(
    assignment: ReviewAssignmentDto,
    booklet: BookletDto,
    submissions: readonly SubmissionDto[],
    submissionId = assignment.pendingSubmissionId ?? 300,
  ): Promise<void> {
    await open(`/formacion/revisiones/${submissionId}`);
    http.expectOne({ method: 'GET', url: ASSIGNMENTS_URL }).flush([assignment]);
    await settle();
    http.expectOne({ method: 'GET', url: BOOKLET_URL }).flush(booklet);
    http.expectOne({ method: 'GET', url: SUBMISSIONS_URL }).flush(submissions);
    await settle();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  function button(testId: string, within: Element = root): HTMLButtonElement {
    return byTestId(testId, within)!.querySelector<HTMLButtonElement>('button')!;
  }

  async function click(testId: string, within: Element = root): Promise<void> {
    button(testId, within).click();
    await settle();
  }

  async function typeObservation(fileId: number, text: string): Promise<void> {
    const textarea = root.querySelector<HTMLTextAreaElement>(`#observation-file-${fileId}`)!;
    textarea.value = text;
    textarea.dispatchEvent(new Event('input'));
    await settle();
  }

  async function selectResult(value: 'OBSERVED' | 'APPROVED'): Promise<void> {
    const radio = root.querySelector<HTMLInputElement>(
      `[data-testid="review-result-group"] input[type="radio"][value="${value}"]`,
    )!;
    radio.click();
    radio.dispatchEvent(new Event('change'));
    await settle();
  }

  function toastKinds(): string[] {
    return TestBed.inject(NotificationToastService)
      .toasts()
      .map((toast) => toast.kind);
  }

  describe('carga y descarga de archivos', () => {
    it('muestra el avance del cuadernillo, los archivos y descarga cada archivo con su nombre', async () => {
      const saved: string[] = [];
      URL.createObjectURL ??= () => '';
      URL.revokeObjectURL ??= () => undefined;
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        saved.push(this.download);
      });

      await loadReview(ACCEPTED_REVIEW_ASSIGNMENT, BOOKLET_FIRST_REVIEWING, [FIRST_UNDER_REVIEW]);

      expect(root.querySelectorAll('[data-testid="submission-step"]')).toHaveLength(3);
      const fileRows = root.querySelectorAll('[data-testid="review-file-item"]');
      expect(fileRows).toHaveLength(2);

      await click('review-file-download', fileRows[0]!);
      http.expectOne({ method: 'GET', url: '/api/v1/files/501' }).flush(new Blob(['%PDF']));
      await settle();
      expect(saved).toEqual(['cuadernillo.pdf']);

      await click('review-file-download', fileRows[1]!);
      http
        .expectOne({ method: 'GET', url: '/api/v1/files/502' })
        .flush(new Blob(['{}']), { status: 404, statusText: 'Not Found' });
      await settle();
      expect(toastKinds()).toEqual(['error']);
      vi.restoreAllMocks();
    });

    it('reutiliza el historial para mostrar versiones anteriores al revisar el segundo envío', async () => {
      await loadReview(
        SECOND_ASSIGNMENT,
        BOOKLET_SECOND_REVIEWING,
        [FIRST_SUBMISSION, SECOND_UNDER_REVIEW],
        301,
      );

      expect(byTestId('previous-submissions-section')).not.toBeNull();
      const cards = root.querySelectorAll('[data-testid="submission-card"]');
      expect(cards).toHaveLength(1);
      expect(cards[0]!.getAttribute('data-submission-id')).toBe('300');
    });

    it('si la asignación está pendiente indica aceptarla primero con enlace a ?asignacion=id', async () => {
      await open('/formacion/revisiones/300');
      http.expectOne({ method: 'GET', url: ASSIGNMENTS_URL }).flush([PENDING_REVIEW_ASSIGNMENT]);
      await settle();

      expect(byTestId('review-assignment-pending')).not.toBeNull();
      expect(byTestId('review-go-to-assignment')?.getAttribute('href')).toBe(
        '/formacion/revisiones?asignacion=400',
      );
      expect(byTestId('review-submit')).toBeNull();
    });

    it('si la asignación fue reemplazada o el cuadernillo devuelve 403 informa sin reintento', async () => {
      await open('/formacion/revisiones/300');
      http
        .expectOne({ method: 'GET', url: ASSIGNMENTS_URL })
        .flush([{ ...REPLACED_REVIEW_ASSIGNMENT, pendingSubmissionId: 300 }]);
      await settle();

      expect(byTestId('review-forbidden')).not.toBeNull();
      expect(byTestId('review-retry')).toBeNull();
    });

    it('con un envío ya revisado muestra la revisión en modo solo lectura', async () => {
      await open('/formacion/revisiones/300');
      http
        .expectOne({ method: 'GET', url: ASSIGNMENTS_URL })
        .flush([{ ...ACCEPTED_REVIEW_ASSIGNMENT, pendingSubmissionId: null }]);
      await settle();
      http.expectOne({ method: 'GET', url: SUBMISSIONS_URL }).flush([FIRST_SUBMISSION]);
      await settle();
      http.expectOne({ method: 'GET', url: BOOKLET_URL }).flush(SUBMITTED_BOOKLET);
      await settle();

      expect(byTestId('review-already-finished')).not.toBeNull();
      expect(byTestId('review-submit')).toBeNull();
      expect(byTestId('file-observation')?.textContent).toContain('tercera reunión');
    });

    it('con identificador inválido no llama a la API', async () => {
      await open('/formacion/revisiones/abc');

      expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    });
  });

  describe('reglas de resultado y observaciones', () => {
    it('en el primer envío solo permite OBSERVED y exige al menos una observación', async () => {
      await loadReview(ACCEPTED_REVIEW_ASSIGNMENT, BOOKLET_FIRST_REVIEWING, [FIRST_UNDER_REVIEW]);

      expect(byTestId('review-result-group')).toBeNull();
      expect(byTestId('first-submission-result-note')).not.toBeNull();

      await click('review-submit');
      expect(byTestId('review-observations-error')).not.toBeNull();
      http.expectNone(FIRST_REVIEW_URL);

      await typeObservation(2, '  Falta la evaluación de la tercera reunión.  ');
      await click('review-submit');
      expect(byTestId('review-observations-error')).toBeNull();
      expect(root.querySelector('dialog[open]')).not.toBeNull();

      await click('review-confirm');
      const req = http.expectOne({ method: 'POST', url: FIRST_REVIEW_URL });
      expect(req.request.body).toEqual({
        result: 'OBSERVED',
        observations: [{ submissionFileId: 2, text: 'Falta la evaluación de la tercera reunión.' }],
      });
      req.flush(FIRST_SUBMISSION);
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http.expectOne({ method: 'GET', url: ASSIGNMENTS_URL }).flush([
        { ...ACCEPTED_REVIEW_ASSIGNMENT, pendingSubmissionId: null },
      ]);
      await settle();
      http.expectOne({ method: 'GET', url: SUBMISSIONS_URL }).flush([FIRST_SUBMISSION]);
      await settle();
      http.expectOne({ method: 'GET', url: BOOKLET_URL }).flush(SUBMITTED_BOOKLET);
      await settle();

      expect(byTestId('review-already-finished')).not.toBeNull();
    });

    it('en el segundo envío exige elegir resultado; APPROVED no requiere observaciones y OBSERVED sí', async () => {
      await loadReview(
        SECOND_ASSIGNMENT,
        BOOKLET_SECOND_REVIEWING,
        [FIRST_SUBMISSION, SECOND_UNDER_REVIEW],
        301,
      );

      expect(byTestId('review-result-group')).not.toBeNull();

      await click('review-submit');
      expect(byTestId('review-result-error')).not.toBeNull();
      http.expectNone(SECOND_REVIEW_URL);

      await selectResult('OBSERVED');
      await click('review-submit');
      expect(byTestId('review-result-error')).toBeNull();
      expect(byTestId('review-observations-error')).not.toBeNull();
      http.expectNone(SECOND_REVIEW_URL);

      await selectResult('APPROVED');
      await click('review-submit');
      expect(byTestId('review-observations-error')).toBeNull();
      await click('review-confirm');

      const req = http.expectOne({ method: 'POST', url: SECOND_REVIEW_URL });
      expect(req.request.body).toEqual({ result: 'APPROVED', observations: [] });
      const approvedSubmission: SubmissionDto = {
        ...SECOND_UNDER_REVIEW,
        status: 'APPROVED',
        review: {
          result: 'APPROVED',
          reviewer: { personId: 11, fullName: 'Rita Paz' },
          finishedAt: '2027-06-01T15:00:00Z',
        },
      };
      req.flush(approvedSubmission);
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http
        .expectOne({ method: 'GET', url: ASSIGNMENTS_URL })
        .flush([{ ...SECOND_ASSIGNMENT, pendingSubmissionId: null }]);
      await settle();
      http
        .expectOne({ method: 'GET', url: SUBMISSIONS_URL })
        .flush([FIRST_SUBMISSION, approvedSubmission]);
      await settle();
      http.expectOne({ method: 'GET', url: BOOKLET_URL }).flush({
        ...BOOKLET_SECOND_REVIEWING,
        submissions: [
          { number: 1, version: 1, status: 'OBSERVED' },
          { number: 2, version: 1, status: 'APPROVED' },
        ],
      });
      await settle();
    });

    it('evita el doble envío mientras se guarda la revisión', async () => {
      await loadReview(ACCEPTED_REVIEW_ASSIGNMENT, BOOKLET_FIRST_REVIEWING, [FIRST_UNDER_REVIEW]);
      await typeObservation(1, 'Revisar el encabezado.');
      await click('review-submit');

      await click('review-confirm');
      await click('review-confirm');

      const req = http.expectOne({ method: 'POST', url: FIRST_REVIEW_URL });
      req.flush(FIRST_SUBMISSION);
      await settle();
      http
        .expectOne({ method: 'GET', url: ASSIGNMENTS_URL })
        .flush([{ ...ACCEPTED_REVIEW_ASSIGNMENT, pendingSubmissionId: null }]);
      await settle();
      http.expectOne({ method: 'GET', url: SUBMISSIONS_URL }).flush([FIRST_SUBMISSION]);
      await settle();
      http.expectOne({ method: 'GET', url: BOOKLET_URL }).flush(SUBMITTED_BOOKLET);
      await settle();
    });
  });

  describe('manejo de errores 403 y 409', () => {
    it('ante 403 al enviar informa que ya no es el revisor asignado y permite salir sin aviso', async () => {
      await loadReview(ACCEPTED_REVIEW_ASSIGNMENT, BOOKLET_FIRST_REVIEWING, [FIRST_UNDER_REVIEW]);
      await typeObservation(1, 'Observación pendiente');
      await click('review-submit');
      await click('review-confirm');

      http
        .expectOne({ method: 'POST', url: FIRST_REVIEW_URL })
        .flush(
          { type: 'urn:dsc:authorization:forbidden', detail: 'Ya no eres el revisor de este cuadernillo.' },
          { status: 403, statusText: 'Forbidden' },
        );
      await settle();

      expect(toastKinds()).toEqual(['error']);
      expect(byTestId('review-forbidden')).not.toBeNull();
      expect(byTestId('review-submit')).toBeNull();

      await TestBed.inject(Router).navigateByUrl('/otra');
      await settle();
      expect(byTestId('other-page')).not.toBeNull();
    });

    it('ante 409 al enviar avisa y recarga para mostrar que ya fue revisado o sigue pendiente', async () => {
      await loadReview(ACCEPTED_REVIEW_ASSIGNMENT, BOOKLET_FIRST_REVIEWING, [FIRST_UNDER_REVIEW]);
      await typeObservation(1, 'Observación pendiente');
      await click('review-submit');
      await click('review-confirm');

      http
        .expectOne({ method: 'POST', url: FIRST_REVIEW_URL })
        .flush(
          { detail: 'Debes aceptar la asignación antes de revisar.' },
          { status: 409, statusText: 'Conflict' },
        );
      await settle();

      expect(toastKinds()).toEqual(['error']);
      http.expectOne({ method: 'GET', url: ASSIGNMENTS_URL }).flush([PENDING_REVIEW_ASSIGNMENT]);
      await settle();

      expect(byTestId('review-assignment-pending')).not.toBeNull();
    });

    it('ante 409 porque el envío ya fue revisado recarga y muestra la revisión terminada', async () => {
      await loadReview(ACCEPTED_REVIEW_ASSIGNMENT, BOOKLET_FIRST_REVIEWING, [FIRST_UNDER_REVIEW]);
      await typeObservation(1, 'Observación duplicada');
      await click('review-submit');
      await click('review-confirm');

      http
        .expectOne({ method: 'POST', url: FIRST_REVIEW_URL })
        .flush(
          { detail: 'Este envío ya fue revisado.' },
          { status: 409, statusText: 'Conflict' },
        );
      await settle();

      expect(toastKinds()).toEqual(['error']);
      http
        .expectOne({ method: 'GET', url: ASSIGNMENTS_URL })
        .flush([{ ...ACCEPTED_REVIEW_ASSIGNMENT, pendingSubmissionId: null }]);
      await settle();
      http.expectOne({ method: 'GET', url: SUBMISSIONS_URL }).flush([FIRST_SUBMISSION]);
      await settle();
      http.expectOne({ method: 'GET', url: BOOKLET_URL }).flush(SUBMITTED_BOOKLET);
      await settle();

      expect(byTestId('review-already-finished')).not.toBeNull();
    });

    it('ante 400 al enviar muestra el motivo y conserva las observaciones escritas', async () => {
      await loadReview(ACCEPTED_REVIEW_ASSIGNMENT, BOOKLET_FIRST_REVIEWING, [FIRST_UNDER_REVIEW]);
      await typeObservation(2, 'Corregir el ciclo de programa');
      await click('review-submit');
      await click('review-confirm');

      const detail = 'El archivo observado no pertenece a esta versión.';
      http
        .expectOne({ method: 'POST', url: FIRST_REVIEW_URL })
        .flush({ detail }, { status: 400, statusText: 'Bad Request' });
      await settle();

      expect(byTestId('review-submit-error')?.textContent).toContain(detail);
      expect(root.querySelector<HTMLTextAreaElement>('#observation-file-2')?.value).toBe(
        'Corregir el ciclo de programa',
      );
    });

    it('permite reintentar cuando falla la carga inicial', async () => {
      await open('/formacion/revisiones/300');
      http.expectOne(ASSIGNMENTS_URL).flush(null, { status: 500, statusText: 'Error' });
      await settle();

      expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('danger');
      await click('review-retry');
      http.expectOne(ASSIGNMENTS_URL).flush([ACCEPTED_REVIEW_ASSIGNMENT]);
      await settle();
      http.expectOne(BOOKLET_URL).flush(BOOKLET_FIRST_REVIEWING);
      http.expectOne(SUBMISSIONS_URL).flush([FIRST_UNDER_REVIEW]);
      await settle();

      expect(byTestId('review-submit')).not.toBeNull();
    });
  });

  describe('aviso antes de salir con texto sin guardar', () => {
    it('avisa al navegar fuera y al cerrar pestaña cuando hay texto sin guardar', async () => {
      await loadReview(ACCEPTED_REVIEW_ASSIGNMENT, BOOKLET_FIRST_REVIEWING, [FIRST_UNDER_REVIEW]);

      // Sin texto, beforeunload no bloquea.
      const cleanUnload = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(cleanUnload);
      expect(cleanUnload.defaultPrevented).toBe(false);

      await typeObservation(2, 'Observación sin guardar');

      // Con texto, beforeunload bloquea.
      const dirtyUnload = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(dirtyUnload);
      expect(dirtyUnload.defaultPrevented).toBe(true);

      // Navegar fuera abre el diálogo de confirmación.
      const router = TestBed.inject(Router);
      const navStay = router.navigateByUrl('/otra');
      await settle();
      expect(byTestId('leave-review-dialog')?.querySelector('dialog[open]')).not.toBeNull();

      await click('leave-review-stay');
      expect(await navStay).toBe(false);
      expect(root.querySelector<HTMLTextAreaElement>('#observation-file-2')?.value).toBe(
        'Observación sin guardar',
      );

      // Confirmar salida permite navegar.
      const navLeave = router.navigateByUrl('/otra');
      await settle();
      await click('leave-review-confirm');
      expect(await navLeave).toBe(true);
      expect(byTestId('other-page')).not.toBeNull();
    });

    it('sin texto sin guardar permite salir directamente sin diálogo', async () => {
      await loadReview(ACCEPTED_REVIEW_ASSIGNMENT, BOOKLET_FIRST_REVIEWING, [FIRST_UNDER_REVIEW]);

      const navigated = await TestBed.inject(Router).navigateByUrl('/otra');
      await settle();

      expect(navigated).toBe(true);
      expect(byTestId('other-page')).not.toBeNull();
    });
  });
});
