import { HttpEventType, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';

import {
  BranchMismatchError,
  BranchUpdatePendingError,
  ModuleNotPresentableError,
  SubmissionOutOfSequenceError,
  SubmissionTooLargeError,
  bookletErrorMessage,
} from '../booklet.errors';
import { FIRST_SUBMISSION, PRESENTABLE_CHECK } from '../booklet.fixtures';
import type { NewSubmission } from '../booklet.models';
import { SubmissionService } from './submission.service';

const SUBMISSIONS_URL = '/api/v1/booklets/5/submissions';
const PDF = new File(['%PDF'], 'cuadernillo.pdf', { type: 'application/pdf' });
const EXCEL = new File(['PK'], 'ciclo.xlsx');
const ANNEXES = [new File(['a'], 'a.pdf'), new File(['b'], 'b.docx')];

const FIRST: NewSubmission = {
  expectedNumber: 1,
  expectedVersion: 1,
  booklet: PDF,
  programCycle: EXCEL,
  attachments: ANNEXES,
  confirmedBranchCode: 'CUBS',
};

/** Suscribe y acumula lo que llega, valores o error. */
function capture<T>(source: Observable<T>): { values: T[]; error?: unknown } {
  const result: { values: T[]; error?: unknown } = { values: [] };
  source.subscribe({
    next: (value) => result.values.push(value),
    error: (error: unknown) => (result.error = error),
  });
  return result;
}

describe('SubmissionService', () => {
  let service: SubmissionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SubmissionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista todas las versiones de los envíos', () => {
    const result = capture(service.getSubmissions(5));
    http.expectOne({ method: 'GET', url: SUBMISSIONS_URL }).flush([FIRST_SUBMISSION]);

    expect(result.values).toEqual([[FIRST_SUBMISSION]]);
  });

  it('sube los archivos en un solo formulario con la secuencia esperada y la rama confirmada', () => {
    capture(service.submit(5, FIRST));
    const request = http.expectOne({ method: 'POST', url: SUBMISSIONS_URL });
    const form = request.request.body as FormData;

    expect(form.get('expectedNumber')).toBe('1');
    expect(form.get('expectedVersion')).toBe('1');
    expect(form.get('confirmedBranchCode')).toBe('CUBS');
    expect((form.get('booklet') as File).name).toBe('cuadernillo.pdf');
    expect((form.get('programCycle') as File).name).toBe('ciclo.xlsx');
    expect(form.getAll('attachments').map((file) => (file as File).name)).toEqual([
      'a.pdf',
      'b.docx',
    ]);
    request.flush(FIRST_SUBMISSION, { status: 201, statusText: 'Created' });
  });

  it('sin rama ni anexos omite esos campos', () => {
    capture(
      service.submit(5, {
        expectedNumber: 2,
        expectedVersion: 3,
        booklet: PDF,
        programCycle: EXCEL,
        attachments: [],
      }),
    );
    const request = http.expectOne(SUBMISSIONS_URL);
    const form = request.request.body as FormData;

    expect(form.has('confirmedBranchCode')).toBe(false);
    expect(form.has('attachments')).toBe(false);
    expect(form.has('presentedModuleIds')).toBe(false);
    expect(form.get('expectedVersion')).toBe('3');
    request.flush(FIRST_SUBMISSION);
  });

  it('repite el campo de módulos presentados por cada módulo elegido', () => {
    capture(service.submit(5, { ...FIRST, expectedNumber: 3, presentedModuleIds: [10, 11] }));
    const request = http.expectOne(SUBMISSIONS_URL);

    expect((request.request.body as FormData).getAll('presentedModuleIds')).toEqual(['10', '11']);
    request.flush(FIRST_SUBMISSION);
  });

  it('traduce el 400 de un módulo que dejó de ser presentable', () => {
    const result = capture(service.submit(5, FIRST));
    http
      .expectOne(SUBMISSIONS_URL)
      .flush(
        { type: 'urn:dsc:submission:module-not-presentable' },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(result.error).toBeInstanceOf(ModuleNotPresentableError);
  });

  it('consulta los módulos presentables del cuadernillo', () => {
    const result = capture(service.getPresentableModules(5));
    http
      .expectOne({ method: 'GET', url: '/api/v1/booklets/5/presentable-modules' })
      .flush(PRESENTABLE_CHECK);

    expect(result.values).toEqual([PRESENTABLE_CHECK]);
  });

  it('informa el avance de la subida y termina con el envío registrado', () => {
    const result = capture(service.submit(5, FIRST));
    const request = http.expectOne(SUBMISSIONS_URL);
    expect(request.request.reportUploadProgress).toBe(true);
    request.event({ type: HttpEventType.UploadProgress, loaded: 25, total: 100 });
    request.event({ type: HttpEventType.UploadProgress, loaded: 60 });
    request.flush(FIRST_SUBMISSION, { status: 201, statusText: 'Created' });

    expect(result.values).toEqual([
      { kind: 'uploading', percent: 25 },
      { kind: 'uploading', percent: null },
      { kind: 'completed', submission: FIRST_SUBMISSION },
    ]);
  });

  it.each([
    ['urn:dsc:submission:out-of-sequence', SubmissionOutOfSequenceError],
    ['urn:dsc:submission:branch-update-pending', BranchUpdatePendingError],
    ['urn:dsc:submission:branch-mismatch', BranchMismatchError],
  ])('traduce %s a su error de dominio', (type, expected) => {
    const result = capture(service.submit(5, FIRST));
    http.expectOne(SUBMISSIONS_URL).flush({ type }, { status: 409, statusText: 'Conflict' });

    expect(result.error).toBeInstanceOf(expected);
  });

  it('ante 413 conserva el límite que indica la API y no muestra el HTML de un proxy', () => {
    const fromApi = capture(service.submit(5, FIRST));
    http
      .expectOne(SUBMISSIONS_URL)
      .flush({ detail: 'El límite es 50 MB.' }, { status: 413, statusText: 'Too Large' });
    expect(bookletErrorMessage(fromApi.error, 'otro')).toBe('El límite es 50 MB.');

    const fromProxy = capture(service.submit(5, FIRST));
    http
      .expectOne(SUBMISSIONS_URL)
      .flush('<html></html>', { status: 413, statusText: 'Too Large' });
    expect(fromProxy.error).toBeInstanceOf(SubmissionTooLargeError);
  });

  it('avisa que la rama es incorrecta', () => {
    const result = capture(service.reportIncorrectBranch(5, 'CUBS'));
    const request = http.expectOne({
      method: 'POST',
      url: '/api/v1/booklets/5/incorrect-branch',
    });
    expect(request.request.body).toEqual({ branchCode: 'CUBS' });
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(result.error).toBeUndefined();
    expect(result.values).toHaveLength(1);
  });

  it('retira el aviso de rama incorrecta', () => {
    const result = capture(service.withdrawIncorrectBranch(5));
    http
      .expectOne({ method: 'DELETE', url: '/api/v1/booklets/5/incorrect-branch' })
      .flush(null, { status: 204, statusText: 'No Content' });

    expect(result.error).toBeUndefined();
    expect(result.values).toHaveLength(1);
  });

  it('descarga un archivo del envío', () => {
    const content = new Blob(['%PDF']);
    const result = capture(service.downloadFile(501));
    const request = http.expectOne({ method: 'GET', url: '/api/v1/files/501' });
    expect(request.request.responseType).toBe('blob');
    request.flush(content);

    expect(result.values).toEqual([content]);
  });
});
