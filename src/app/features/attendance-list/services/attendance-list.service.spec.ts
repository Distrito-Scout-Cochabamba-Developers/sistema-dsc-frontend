import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import type {
  AttendanceCorrectionDto,
  AttendanceListDto,
  AttendanceSessionDto,
} from '../attendance-list.models';
import {
  AttendanceAlreadyRecordedError,
  AttendanceForbiddenError,
  AttendanceNotRecordedError,
  AttendanceRecordingClosedError,
  InvalidAttendanceEntriesError,
  NoAttendanceChangesError,
  SessionCancelledError,
  SessionNotStartedError,
} from '../attendance-list.errors';
import { AttendanceListService } from './attendance-list.service';

const SESSION: AttendanceSessionDto = {
  scheduleId: 88,
  programmingId: 15,
  moduleName: 'Módulo 3 - Programa de jóvenes',
  partNumber: 2,
  sessionDate: '2026-12-03',
  startTime: '09:00',
  endTime: '12:00',
  cancelled: false,
  isRecorded: false,
  canRecord: true,
  recordingBlock: null,
};

const LIST: AttendanceListDto = {
  scheduleId: 88,
  programmingId: 15,
  moduleName: 'Módulo 3 - Programa de jóvenes',
  sessionDate: '2026-12-03',
  cancelled: false,
  isRecorded: true,
  recordedBy: { userId: 3, personId: 7, fullName: 'María Rojas' },
  recordedAt: '2026-12-04T14:02:11Z',
  canRecord: false,
  recordingBlock: null,
  canCorrect: true,
  attendees: [
    {
      enrollmentId: 41,
      personId: 12,
      firstName: 'Ana',
      lastName: 'Quispe Mamani',
      ciNumber: '6543210',
      ciExtension: 'CB',
      attendeeType: 'LEADER',
      present: true,
    },
    {
      enrollmentId: 42,
      personId: 13,
      firstName: 'Luis',
      lastName: 'Choque',
      ciNumber: '7654321',
      ciExtension: null,
      attendeeType: 'ROVER_WITHOUT_ACCOUNT',
      present: false,
    },
  ],
};

const LIST_URL = '/api/v1/sessions/88/attendance-list';

const CORRECTIONS_URL = `${LIST_URL}/corrections`;

const CORRECTION: AttendanceCorrectionDto = {
  id: 5,
  enrollmentId: 42,
  attendeeFullName: 'Luis Choque',
  attendeeType: 'ROVER_WITHOUT_ACCOUNT',
  previousPresent: false,
  newPresent: true,
  reason: 'Firmó la planilla en papel',
  correctedBy: { userId: 3, personId: 7, fullName: 'María Rojas' },
  correctedAt: '2026-12-05T13:20:00Z',
};

const ENTRIES = [{ enrollmentId: 42, present: true }];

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

describe('AttendanceListService', () => {
  let service: AttendanceListService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AttendanceListService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('lista las sesiones a anotar con alcance y rango de fechas', () => {
    let result: readonly AttendanceSessionDto[] | undefined;
    service
      .listSessions({ scope: 'all', from: '2026-12-01', to: '2026-12-31' })
      .subscribe((sessions) => (result = sessions));

    const req = http.expectOne((r) => r.url === '/api/v1/attendance-lists/sessions');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('scope')).toBe('all');
    expect(req.request.params.get('from')).toBe('2026-12-01');
    expect(req.request.params.get('to')).toBe('2026-12-31');
    req.flush([SESSION]);

    expect(result).toEqual([SESSION]);
  });

  it('sin filtros no envía parámetros y deja que la API aplique sus valores por defecto', () => {
    service.listSessions().subscribe();

    const req = http.expectOne('/api/v1/attendance-lists/sessions');
    expect(req.request.params.keys()).toEqual([]);
    req.flush([]);
  });

  it('obtiene la lista de inscritos de una sesión con su anotación', () => {
    let result: AttendanceListDto | undefined;
    service.getList(88).subscribe((list) => (result = list));

    const req = http.expectOne(LIST_URL);
    expect(req.request.method).toBe('GET');
    req.flush(LIST);

    expect(result).toEqual(LIST);
  });

  it('anota la lista enviando todas las inscripciones, presentes y ausentes', () => {
    const entries = [
      { enrollmentId: 41, present: true },
      { enrollmentId: 42, present: false },
    ];
    let result: AttendanceListDto | undefined;
    service.recordList(88, { entries }).subscribe((list) => (result = list));

    const req = http.expectOne(LIST_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ entries });
    req.flush(LIST, { status: 201, statusText: 'Created' });

    expect(result).toEqual(LIST);
  });

  it('corrige entradas de la lista anotada con un motivo y devuelve la lista actualizada', () => {
    const payload = {
      entries: [{ enrollmentId: 42, present: true }],
      reason: 'Firmó la planilla en papel',
    };
    let result: AttendanceListDto | undefined;
    service.correctList(88, payload).subscribe((list) => (result = list));

    const req = http.expectOne(CORRECTIONS_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(LIST);

    expect(result).toEqual(LIST);
  });

  it('corrige sin motivo cuando la Secretaría Distrital no lo indica', () => {
    const payload = { entries: [{ enrollmentId: 42, present: true }] };
    service.correctList(88, payload).subscribe();

    const req = http.expectOne(CORRECTIONS_URL);
    expect(req.request.body).toEqual(payload);
    req.flush(LIST);
  });

  it('obtiene el historial de correcciones en el orden que entrega la API', () => {
    const older: AttendanceCorrectionDto = {
      ...CORRECTION,
      id: 4,
      enrollmentId: 41,
      reason: null,
      correctedAt: '2026-12-04T18:00:00Z',
    };
    let result: readonly AttendanceCorrectionDto[] | undefined;
    service.listCorrections(88).subscribe((items) => (result = items));

    const req = http.expectOne(CORRECTIONS_URL);
    expect(req.request.method).toBe('GET');
    req.flush([CORRECTION, older]);

    expect(result).toEqual([CORRECTION, older]);
  });

  describe('errores del contrato', () => {
    function recordFailing(status: number, type: string): unknown {
      let error: unknown;
      service
        .recordList(88, { entries: ENTRIES })
        .subscribe({ error: (e: unknown) => (error = e) });
      const { body, options } = problem(status, type);
      http.expectOne(LIST_URL).flush(body, options);
      return error;
    }

    function correctFailing(status: number, type: string): unknown {
      let error: unknown;
      service
        .correctList(88, { entries: ENTRIES })
        .subscribe({ error: (e: unknown) => (error = e) });
      const { body, options } = problem(status, type);
      http.expectOne(CORRECTIONS_URL).flush(body, options);
      return error;
    }

    it('al anotar una sesión cancelada lanza SessionCancelledError', () => {
      const error = recordFailing(409, 'urn:dsc:attendance:session-cancelled');

      expect(error).toBeInstanceOf(SessionCancelledError);
      expect((error as SessionCancelledError).cause).toBeInstanceOf(HttpErrorResponse);
    });

    it('al anotar antes de que comience la sesión lanza SessionNotStartedError', () => {
      expect(recordFailing(409, 'urn:dsc:attendance:session-not-started')).toBeInstanceOf(
        SessionNotStartedError,
      );
    });

    it('al anotar con el plazo cerrado lanza AttendanceRecordingClosedError', () => {
      expect(recordFailing(409, 'urn:dsc:attendance:recording-closed')).toBeInstanceOf(
        AttendanceRecordingClosedError,
      );
    });

    it('al anotar una lista ya anotada lanza AttendanceAlreadyRecordedError', () => {
      expect(recordFailing(409, 'urn:dsc:attendance:already-recorded')).toBeInstanceOf(
        AttendanceAlreadyRecordedError,
      );
    });

    it('al anotar con inscripciones faltantes o ajenas lanza InvalidAttendanceEntriesError', () => {
      expect(recordFailing(400, 'urn:dsc:attendance:invalid-entries')).toBeInstanceOf(
        InvalidAttendanceEntriesError,
      );
    });

    it('al anotar sin ser Disertante ni rol de registro lanza AttendanceForbiddenError', () => {
      expect(recordFailing(403, 'urn:dsc:authorization:forbidden')).toBeInstanceOf(
        AttendanceForbiddenError,
      );
    });

    it('al corregir con un rol no autorizado lanza AttendanceForbiddenError', () => {
      expect(correctFailing(403, 'urn:dsc:authorization:forbidden')).toBeInstanceOf(
        AttendanceForbiddenError,
      );
    });

    it('al corregir una lista no anotada lanza AttendanceNotRecordedError', () => {
      expect(correctFailing(409, 'urn:dsc:attendance:not-recorded')).toBeInstanceOf(
        AttendanceNotRecordedError,
      );
    });

    it('al corregir sin cambiar ningún valor lanza NoAttendanceChangesError', () => {
      expect(correctFailing(400, 'urn:dsc:attendance:no-changes')).toBeInstanceOf(
        NoAttendanceChangesError,
      );
    });

    it('al corregir una inscripción ajena lanza InvalidAttendanceEntriesError', () => {
      expect(correctFailing(400, 'urn:dsc:attendance:invalid-entries')).toBeInstanceOf(
        InvalidAttendanceEntriesError,
      );
    });

    it('al leer la lista de una sesión ajena lanza AttendanceForbiddenError', () => {
      let error: unknown;
      service.getList(88).subscribe({ error: (e: unknown) => (error = e) });
      const { body, options } = problem(403, 'urn:dsc:authorization:forbidden');
      http.expectOne(LIST_URL).flush(body, options);

      expect(error).toBeInstanceOf(AttendanceForbiddenError);
    });

    it('al leer el historial sin permiso lanza AttendanceForbiddenError', () => {
      let error: unknown;
      service.listCorrections(88).subscribe({ error: (e: unknown) => (error = e) });
      const { body, options } = problem(403, 'urn:dsc:authorization:forbidden');
      http.expectOne(CORRECTIONS_URL).flush(body, options);

      expect(error).toBeInstanceOf(AttendanceForbiddenError);
    });

    it('deja pasar sin traducir los errores sin type del contrato', () => {
      let error: unknown;
      service.getList(999).subscribe({ error: (e: unknown) => (error = e) });
      http
        .expectOne('/api/v1/sessions/999/attendance-list')
        .flush({ type: 'about:blank', status: 404 }, { status: 404, statusText: 'Not Found' });

      expect(error).toBeInstanceOf(HttpErrorResponse);
      expect((error as HttpErrorResponse).status).toBe(404);
    });

    it('al listar sesiones con scope=all sin rol lanza AttendanceForbiddenError', () => {
      let error: unknown;
      service.listSessions({ scope: 'all' }).subscribe({ error: (e: unknown) => (error = e) });
      const { body, options } = problem(403, 'urn:dsc:authorization:forbidden');
      http.expectOne((r) => r.url === '/api/v1/attendance-lists/sessions').flush(body, options);

      expect(error).toBeInstanceOf(AttendanceForbiddenError);
    });
  });
});
