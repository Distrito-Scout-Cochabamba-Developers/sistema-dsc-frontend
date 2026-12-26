import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  ApprovalDateInFutureError,
  CertificateAlreadyUsedError,
  CertificateRequiredError,
  DuplicatePriorModuleError,
  InvalidCertificateError,
  LeaderSearchTooShortError,
  PriorModuleNotFoundError,
  TrainingHistoryForbiddenError,
  TrainingLeaderNotFoundError,
} from '../training-history.errors';
import type {
  LeaderSearchResultDto,
  PriorModuleRecordDto,
  RegisterPriorModuleDto,
  TrainingHistoryDto,
  UploadedFileDto,
} from '../training-history.models';
import { TrainingHistoryService } from './training-history.service';

const HISTORY: TrainingHistoryDto = {
  leader: { personId: 42, fullName: 'Ana Rojas', ci: '6543210' },
  asOf: '2026-12-05',
  levels: [
    {
      levelCode: 'PJ_BASIC',
      levelName: 'Nivel Básico PJ',
      lineCode: 'PJ',
      grantedOn: '2025-08-10',
      origin: 'MANUAL_REGISTRATION',
      grantedBy: { personId: 7, fullName: 'Luis Paz' },
    },
  ],
  modules: [
    {
      moduleId: 12,
      moduleName: 'Introducción al Programa',
      lineCodes: ['PJ'],
      kind: 'MANDATORY',
      mandatoryForLevelCodes: ['PJ_BASIC'],
      approved: true,
      approvalDate: '2025-03-15',
      presentableToday: true,
      usedInLevel: null,
      reservedForLevelCode: null,
      origin: 'SYSTEM',
      registeredBy: null,
      certificateFileId: null,
    },
    {
      moduleId: 18,
      moduleName: 'Gestión de grupos',
      lineCodes: ['GI'],
      kind: 'VOLUNTARY',
      mandatoryForLevelCodes: [],
      approved: true,
      approvalDate: '2023-02-01',
      presentableToday: false,
      usedInLevel: null,
      reservedForLevelCode: null,
      origin: 'MANUAL_REGISTRATION',
      registeredBy: { personId: 7, fullName: 'Luis Paz' },
      certificateFileId: 301,
    },
  ],
  taughtModules: [],
};

const REGISTER: RegisterPriorModuleDto = {
  moduleId: 18,
  approvalDate: '2023-02-01',
  certificateFileId: 301,
  notes: 'Curso 2023 en La Paz',
};

const RECORD: PriorModuleRecordDto = {
  id: 9,
  personId: 42,
  moduleId: 18,
  approvalDate: '2023-02-01',
  origin: 'MANUAL_REGISTRATION',
  registeredBy: { personId: 7, fullName: 'Luis Paz' },
  registeredAt: '2026-12-05T14:20:00Z',
  certificateFileId: 301,
};

function problem(status: number, type: string) {
  return {
    body: { type, title: 'Problema', status, detail: 'Detalle del servidor' },
    options: {
      status,
      statusText: 'Error',
      headers: { 'Content-Type': 'application/problem+json' },
    },
  };
}

describe('TrainingHistoryService', () => {
  let service: TrainingHistoryService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TrainingHistoryService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('obtiene el historial formativo del dirigente autenticado', () => {
    let result: TrainingHistoryDto | undefined;
    service.getMyHistory().subscribe((history) => (result = history));

    const req = http.expectOne('/api/v1/me/training-history');
    expect(req.request.method).toBe('GET');
    req.flush(HISTORY);

    expect(result).toEqual(HISTORY);
  });

  it('traduce la sesión sin dirigente asociado a TrainingLeaderNotFoundError', () => {
    let error: unknown;
    service.getMyHistory().subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(404, 'urn:dsc:training-history:leader-not-found');
    http.expectOne('/api/v1/me/training-history').flush(body, options);

    expect(error).toBeInstanceOf(TrainingLeaderNotFoundError);
    expect((error as TrainingLeaderNotFoundError).cause).toBeInstanceOf(HttpErrorResponse);
  });

  it('obtiene el historial formativo de otro dirigente por su personId', () => {
    let result: TrainingHistoryDto | undefined;
    service.getLeaderHistory(42).subscribe((history) => (result = history));

    const req = http.expectOne('/api/v1/leaders/42/training-history');
    expect(req.request.method).toBe('GET');
    req.flush(HISTORY);

    expect(result).toEqual(HISTORY);
  });

  it('traduce el historial ajeno sin autorización a TrainingHistoryForbiddenError', () => {
    let error: unknown;
    service.getLeaderHistory(42).subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(403, 'urn:dsc:authorization:forbidden');
    http.expectOne('/api/v1/leaders/42/training-history').flush(body, options);

    expect(error).toBeInstanceOf(TrainingHistoryForbiddenError);
  });

  it('traduce el dirigente inexistente a TrainingLeaderNotFoundError', () => {
    let error: unknown;
    service.getLeaderHistory(999).subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(404, 'urn:dsc:training-history:leader-not-found');
    http.expectOne('/api/v1/leaders/999/training-history').flush(body, options);

    expect(error).toBeInstanceOf(TrainingLeaderNotFoundError);
  });

  it('sube el certificado del módulo previo con su propósito', () => {
    const file = new File(['%PDF-1.4'], 'cert.pdf', { type: 'application/pdf' });
    const uploaded: UploadedFileDto = {
      id: 301,
      originalName: 'cert.pdf',
      contentType: 'application/pdf',
      sizeBytes: 8,
    };
    let result: UploadedFileDto | undefined;
    service.uploadCertificate(file).subscribe((value) => (result = value));

    const req = http.expectOne('/api/v1/files');
    expect(req.request.method).toBe('POST');
    const form = req.request.body as FormData;
    expect(form.get('file')).toBe(file);
    expect(form.get('purpose')).toBe('PRIOR_MODULE_CERTIFICATE');
    req.flush(uploaded, { status: 201, statusText: 'Created' });

    expect(result).toEqual(uploaded);
  });

  it('registra un módulo aprobado previo al sistema para un dirigente', () => {
    let result: PriorModuleRecordDto | undefined;
    service.registerPriorModule(42, REGISTER).subscribe((record) => (result = record));

    const req = http.expectOne('/api/v1/leaders/42/prior-modules');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(REGISTER);
    req.flush(RECORD, { status: 201, statusText: 'Created' });

    expect(result).toEqual(RECORD);
  });

  it.each([
    [400, 'urn:dsc:training-history:certificate-required', CertificateRequiredError],
    [400, 'urn:dsc:training-history:invalid-certificate', InvalidCertificateError],
    [409, 'urn:dsc:training-history:certificate-already-used', CertificateAlreadyUsedError],
    [400, 'urn:dsc:training-history:approval-date-in-future', ApprovalDateInFutureError],
    [400, 'urn:dsc:training-history:module-not-found', PriorModuleNotFoundError],
    [409, 'urn:dsc:training-history:duplicate-prior-module', DuplicatePriorModuleError],
    [404, 'urn:dsc:training-history:leader-not-found', TrainingLeaderNotFoundError],
    [403, 'urn:dsc:authorization:forbidden', TrainingHistoryForbiddenError],
  ])(
    'traduce el rechazo %i %s del registro manual a su error de dominio',
    (status, type, expected) => {
      let error: unknown;
      service.registerPriorModule(42, REGISTER).subscribe({ error: (e: unknown) => (error = e) });

      const { body, options } = problem(status, type);
      http.expectOne('/api/v1/leaders/42/prior-modules').flush(body, options);

      expect(error).toBeInstanceOf(expected);
    },
  );

  it('busca dirigentes por Carnet de Identidad con el límite por defecto', () => {
    const found: readonly LeaderSearchResultDto[] = [
      { personId: 42, fullName: 'Ana Rojas', ci: '6543210', groupName: 'Grupo 5 San Andrés' },
    ];
    let result: readonly LeaderSearchResultDto[] | undefined;
    service.searchLeaders(' 654 ').subscribe((items) => (result = items));

    const req = http.expectOne((r) => r.url === '/api/v1/training-history/leaders');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('search')).toBe('654');
    expect(req.request.params.get('limit')).toBe('10');
    req.flush(found);

    expect(result).toEqual(found);
  });

  it('busca dirigentes con un límite indicado', () => {
    service.searchLeaders('Rojas', 5).subscribe();

    const req = http.expectOne((r) => r.url === '/api/v1/training-history/leaders');
    expect(req.request.params.get('search')).toBe('Rojas');
    expect(req.request.params.get('limit')).toBe('5');
    req.flush([]);
  });

  it('traduce la búsqueda demasiado corta a LeaderSearchTooShortError', () => {
    let error: unknown;
    service.searchLeaders('65').subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(400, 'urn:dsc:training-history:search-too-short');
    http.expectOne((r) => r.url === '/api/v1/training-history/leaders').flush(body, options);

    expect(error).toBeInstanceOf(LeaderSearchTooShortError);
  });

  it('traduce la búsqueda sin rol lector a TrainingHistoryForbiddenError', () => {
    let error: unknown;
    service.searchLeaders('6543').subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(403, 'urn:dsc:authorization:forbidden');
    http.expectOne((r) => r.url === '/api/v1/training-history/leaders').flush(body, options);

    expect(error).toBeInstanceOf(TrainingHistoryForbiddenError);
  });

  it('deja pasar sin traducir los errores sin type del contrato', () => {
    let error: unknown;
    service.getMyHistory().subscribe({ error: (e: unknown) => (error = e) });

    http
      .expectOne('/api/v1/me/training-history')
      .flush({ title: 'Error interno', status: 500 }, { status: 500, statusText: 'Server Error' });

    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as HttpErrorResponse).status).toBe(500);
  });
});
