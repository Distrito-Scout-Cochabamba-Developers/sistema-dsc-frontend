import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  CertificateAlreadyUsedError,
  GrantNotFoundError,
  GrantedOnInFutureError,
  InvalidCertificateError,
  LevelAlreadyGrantedError,
  LevelAlreadyWithdrawnError,
  LevelNotFoundError,
  TrainingHistoryForbiddenError,
  TrainingLeaderNotFoundError,
  WithdrawalReasonRequiredError,
  WithdrawalReasonTooLongError,
  trainingHistoryErrorMessage,
} from '../training-history.errors';
import type {
  GrantTrainingLevelDto,
  LeaderTrainingLevelDto,
  TrainingLevelCatalogItemDto,
  UploadedFileDto,
} from '../training-history.models';
import { TrainingLevelGrantsService } from './training-level-grants.service';

const LEVELS_URL = '/api/v1/leaders/42/training-levels';

const CURRENT: LeaderTrainingLevelDto = {
  id: 11,
  levelCode: 'IM_III',
  levelName: 'Insignia de Madera Nivel III',
  lineCode: 'PJ',
  grantedOn: '2025-08-10',
  grantedAt: '2026-12-05T14:20:00Z',
  origin: 'MANUAL_REGISTRATION',
  grantedBy: { personId: 7, fullName: 'Luis Paz' },
  certificateFileId: 301,
  current: true,
  withdrawal: null,
};

const GRANT: GrantTrainingLevelDto = {
  levelCode: 'IM_III',
  grantedOn: '2025-08-10',
  certificateFileId: 301,
  notes: 'Curso en La Paz',
};

const WITHDRAWN: LeaderTrainingLevelDto = {
  ...CURRENT,
  id: 10,
  origin: 'LEVEL_CONFIRMATION',
  certificateFileId: null,
  current: false,
  withdrawal: {
    reason: 'Registrado por error',
    withdrawnAt: '2026-12-04T10:00:00Z',
    withdrawnBy: { personId: 8, fullName: 'Eva Mamani' },
  },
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

function expectDomainError(error: unknown, expected: abstract new (...args: never[]) => Error) {
  expect(error).toBeInstanceOf(expected);
  const message = trainingHistoryErrorMessage(error, 'respaldo');
  expect(message).not.toBe('respaldo');
  expect(message).not.toBe('Detalle del servidor');
}

describe('TrainingLevelGrantsService', () => {
  let service: TrainingLevelGrantsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TrainingLevelGrantsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('lista los niveles vigentes y retirados en el orden de la API', () => {
    let result: readonly LeaderTrainingLevelDto[] | undefined;
    service.listLevels(42).subscribe((levels) => (result = levels));

    const req = http.expectOne(LEVELS_URL);
    expect(req.request.method).toBe('GET');
    req.flush([CURRENT, WITHDRAWN]);

    expect(result).toEqual([CURRENT, WITHDRAWN]);
  });

  it.each([
    [403, 'urn:dsc:authorization:forbidden', TrainingHistoryForbiddenError],
    [404, 'urn:dsc:training-history:leader-not-found', TrainingLeaderNotFoundError],
  ])('traduce el rechazo %i %s de la lista', (status, type, expected) => {
    let error: unknown;
    service.listLevels(42).subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(status, type);
    http.expectOne(LEVELS_URL).flush(body, options);

    expect(error).toBeInstanceOf(expected);
  });

  it('deja pasar sin traducir los errores ajenos al contrato', () => {
    let error: unknown;
    service.listLevels(42).subscribe({ error: (e: unknown) => (error = e) });

    http
      .expectOne(LEVELS_URL)
      .flush({ title: 'Error interno', status: 500 }, { status: 500, statusText: 'Server Error' });

    expect(error).toBeInstanceOf(HttpErrorResponse);
  });

  it('ofrece del catálogo solo los niveles activos, los únicos que pueden otorgarse', () => {
    const active = { code: 'IM_III', name: 'IM III', trainingLineCode: 'PJ', isActive: true };
    const inactive = { code: 'OLD', name: 'Antiguo', trainingLineCode: 'GI', isActive: false };
    let result: readonly TrainingLevelCatalogItemDto[] | undefined;
    service.listGrantableLevels().subscribe((levels) => (result = levels));

    const req = http.expectOne('/api/v1/training-levels');
    expect(req.request.method).toBe('GET');
    req.flush([active, inactive]);

    expect(result).toEqual([active]);
  });

  it('registra un nivel a mano y devuelve el nivel otorgado', () => {
    let result: LeaderTrainingLevelDto | undefined;
    service.grantLevel(42, GRANT).subscribe((level) => (result = level));

    const req = http.expectOne(LEVELS_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(GRANT);
    req.flush(CURRENT, { status: 201, statusText: 'Created' });

    expect(result).toEqual(CURRENT);
  });

  it.each([
    [400, 'urn:dsc:training-level:granted-on-in-future', GrantedOnInFutureError],
    [400, 'urn:dsc:training-level:level-not-found', LevelNotFoundError],
    [400, 'urn:dsc:training-level:invalid-certificate', InvalidCertificateError],
    [409, 'urn:dsc:training-level:already-granted', LevelAlreadyGrantedError],
    [409, 'urn:dsc:training-level:certificate-already-used', CertificateAlreadyUsedError],
    [403, 'urn:dsc:authorization:forbidden', TrainingHistoryForbiddenError],
    [404, 'urn:dsc:training-history:leader-not-found', TrainingLeaderNotFoundError],
  ])('traduce el rechazo %i %s del registro', (status, type, expected) => {
    let error: unknown;
    service.grantLevel(42, GRANT).subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(status, type);
    http.expectOne(LEVELS_URL).flush(body, options);

    expectDomainError(error, expected);
  });

  it('retira un nivel con su motivo y devuelve el nivel retirado', () => {
    let result: LeaderTrainingLevelDto | undefined;
    service.withdrawLevel(42, 10, 'Registrado por error').subscribe((level) => (result = level));

    const req = http.expectOne(`${LEVELS_URL}/10/withdrawal`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ reason: 'Registrado por error' });
    req.flush(WITHDRAWN);

    expect(result).toEqual(WITHDRAWN);
  });

  it.each([
    [400, 'urn:dsc:training-level:withdrawal-reason-required', WithdrawalReasonRequiredError],
    [400, 'urn:dsc:training-level:withdrawal-reason-too-long', WithdrawalReasonTooLongError],
    [404, 'urn:dsc:training-level:grant-not-found', GrantNotFoundError],
    [409, 'urn:dsc:training-level:already-withdrawn', LevelAlreadyWithdrawnError],
    [403, 'urn:dsc:authorization:forbidden', TrainingHistoryForbiddenError],
    [404, 'urn:dsc:training-history:leader-not-found', TrainingLeaderNotFoundError],
  ])('traduce el rechazo %i %s del retiro', (status, type, expected) => {
    let error: unknown;
    service.withdrawLevel(42, 10, 'Motivo').subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(status, type);
    http.expectOne(`${LEVELS_URL}/10/withdrawal`).flush(body, options);

    expectDomainError(error, expected);
  });

  it('sube el certificado del nivel con su propósito', () => {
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
    expect(form.get('purpose')).toBe('TRAINING_LEVEL_CERTIFICATE');
    req.flush(uploaded, { status: 201, statusText: 'Created' });

    expect(result).toEqual(uploaded);
  });
});
