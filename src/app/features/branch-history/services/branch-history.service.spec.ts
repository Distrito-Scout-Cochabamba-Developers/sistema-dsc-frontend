import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import type {
  BranchHistoryDto,
  BranchRecordDto,
  WriteBranchRecordDto,
} from '../branch-history.models';
import {
  BranchRecordAlreadyClosedError,
  CurrentPrimaryBranchExistsError,
  BranchRecordForbiddenError,
  InvalidBranchRecordDatesError,
} from '../branch-history.errors';
import { BranchHistoryService } from './branch-history.service';

const RECORD: BranchRecordDto = {
  id: 7,
  scoutGroupId: 3,
  scoutGroupName: 'Grupo Scout Tunari',
  branchCode: 'SCOUTS',
  branchName: 'Exploradores',
  positionId: 2,
  positionName: 'Responsable de unidad',
  startDate: '2024-02-01',
  endDate: null,
  isPrimary: true,
  isCurrent: true,
};

const HISTORY: BranchHistoryDto = {
  currentBranch: { code: 'SCOUTS', name: 'Exploradores' },
  records: [RECORD],
};

const WRITE: WriteBranchRecordDto = {
  scoutGroupId: 3,
  branchCode: 'SCOUTS',
  positionId: 2,
  startDate: '2024-02-01',
  endDate: null,
  isPrimary: true,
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

describe('BranchHistoryService', () => {
  let service: BranchHistoryService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BranchHistoryService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('obtiene el historial de rama del dirigente autenticado', () => {
    let result: BranchHistoryDto | undefined;
    service.getMyHistory().subscribe((history) => (result = history));

    const req = http.expectOne('/api/v1/me/branch-history');
    expect(req.request.method).toBe('GET');
    req.flush(HISTORY);

    expect(result).toEqual(HISTORY);
  });

  it('crea un registro en el historial propio', () => {
    let result: BranchRecordDto | undefined;
    service.createRecord(WRITE).subscribe((record) => (result = record));

    const req = http.expectOne('/api/v1/me/branch-history');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(WRITE);
    req.flush(RECORD, { status: 201, statusText: 'Created' });

    expect(result).toEqual(RECORD);
  });

  it('corrige un registro propio por su id', () => {
    const corrected = { ...WRITE, startDate: '2024-01-15' };
    service.updateRecord(7, corrected).subscribe();

    const req = http.expectOne('/api/v1/me/branch-history/7');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(corrected);
    req.flush(RECORD);
  });

  it('cierra un registro con su fecha de fin', () => {
    let result: BranchRecordDto | undefined;
    service.closeRecord(7, '2025-12-31').subscribe((record) => (result = record));

    const req = http.expectOne('/api/v1/me/branch-history/7/close');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ endDate: '2025-12-31' });
    const closed = { ...RECORD, endDate: '2025-12-31', isCurrent: false };
    req.flush(closed);

    expect(result).toEqual(closed);
  });

  it('lista los grupos scout activos del catálogo', () => {
    const groups = [{ id: 3, name: 'Grupo Scout Tunari' }];
    let result: unknown;
    service.listScoutGroups().subscribe((items) => (result = items));

    const req = http.expectOne('/api/v1/scout-groups');
    expect(req.request.method).toBe('GET');
    req.flush(groups);

    expect(result).toEqual(groups);
  });

  it('lista las ramas con su código estable', () => {
    const branches = [
      { code: 'CUBS', name: 'Lobatos' },
      { code: 'ROVERS', name: 'Rovers' },
    ];
    let result: unknown;
    service.listBranches().subscribe((items) => (result = items));

    const req = http.expectOne('/api/v1/branches');
    expect(req.request.method).toBe('GET');
    req.flush(branches);

    expect(result).toEqual(branches);
  });

  it('lista los cargos del catálogo', () => {
    const positions = [
      { id: 2, name: 'Responsable de unidad', description: 'Incluye manada, tropa, unidad y clan' },
    ];
    let result: unknown;
    service.listScoutPositions().subscribe((items) => (result = items));

    const req = http.expectOne('/api/v1/scout-positions');
    expect(req.request.method).toBe('GET');
    req.flush(positions);

    expect(result).toEqual(positions);
  });

  it('traduce el conflicto de principal vigente a CurrentPrimaryBranchExistsError', () => {
    let error: unknown;
    service.createRecord(WRITE).subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(409, 'urn:dsc:branch-history:current-primary-exists');
    http.expectOne('/api/v1/me/branch-history').flush(body, options);

    expect(error).toBeInstanceOf(CurrentPrimaryBranchExistsError);
    expect((error as CurrentPrimaryBranchExistsError).cause).toBeInstanceOf(HttpErrorResponse);
  });

  it('traduce las fechas inválidas al corregir a InvalidBranchRecordDatesError', () => {
    let error: unknown;
    service.updateRecord(7, WRITE).subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(400, 'urn:dsc:branch-history:invalid-dates');
    http.expectOne('/api/v1/me/branch-history/7').flush(body, options);

    expect(error).toBeInstanceOf(InvalidBranchRecordDatesError);
  });

  it('traduce el acceso a un registro ajeno a BranchRecordForbiddenError', () => {
    let error: unknown;
    service.closeRecord(99, '2025-12-31').subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(403, 'urn:dsc:authorization:forbidden');
    http.expectOne('/api/v1/me/branch-history/99/close').flush(body, options);

    expect(error).toBeInstanceOf(BranchRecordForbiddenError);
  });

  it('traduce el cierre de un registro ya cerrado a BranchRecordAlreadyClosedError', () => {
    let error: unknown;
    service.closeRecord(7, '2025-12-31').subscribe({ error: (e: unknown) => (error = e) });

    const { body, options } = problem(409, 'urn:dsc:branch-history:already-closed');
    http.expectOne('/api/v1/me/branch-history/7/close').flush(body, options);

    expect(error).toBeInstanceOf(BranchRecordAlreadyClosedError);
  });

  it('deja pasar sin traducir los errores sin type del contrato', () => {
    let error: unknown;
    service.createRecord(WRITE).subscribe({ error: (e: unknown) => (error = e) });

    http
      .expectOne('/api/v1/me/branch-history')
      .flush(
        { title: 'One or more validation errors occurred.', status: 400 },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as HttpErrorResponse).status).toBe(400);
  });
});
