import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, OperatorFunction, catchError, throwError } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import type {
  AttendanceCorrectionDto,
  AttendanceListDto,
  AttendanceSessionDto,
  AttendanceSessionsQuery,
  CorrectAttendanceListDto,
  RecordAttendanceListDto,
} from '../attendance-list.models';
import { toAttendanceListError } from '../attendance-list.errors';

/** Relanza los errores HTTP del contrato como errores de dominio de la lista de asistencia. */
function domainErrors<T>(): OperatorFunction<T, T> {
  return catchError((error: unknown) => throwError(() => toAttendanceListError(error)));
}

function listPath(scheduleId: number): string {
  return apiUrl(`/api/v1/sessions/${scheduleId}/attendance-list`);
}

/**
 * Consume la API de la lista de asistencia por sesión: sesiones a anotar, inscritos y anotación,
 * más la corrección de la Secretaría Distrital y su historial.
 */
@Injectable({ providedIn: 'root' })
export class AttendanceListService {
  private readonly http = inject(HttpClient);

  /**
   * Lista las sesiones que el usuario puede anotar.
   *
   * @param query - Alcance y rango de fechas; los omitidos los decide la API (`scope=mine`).
   * @returns Observable con las sesiones.
   * @throws {AttendanceForbiddenError} Si pide `scope=all` sin un rol de registro de asistencia.
   */
  listSessions(query: AttendanceSessionsQuery = {}): Observable<readonly AttendanceSessionDto[]> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value) {
        params = params.set(key, value);
      }
    }
    return this.http
      .get<readonly AttendanceSessionDto[]>(apiUrl('/api/v1/attendance-lists/sessions'), { params })
      .pipe(domainErrors());
  }

  /**
   * Obtiene los inscritos de una sesión (dirigentes y Rover sin cuenta) con su anotación, si existe.
   *
   * @param scheduleId - Identificador de la sesión.
   * @returns Observable con la lista.
   * @throws {AttendanceForbiddenError} Si no es Disertante de la sesión ni tiene un rol de registro.
   */
  getList(scheduleId: number): Observable<AttendanceListDto> {
    return this.http.get<AttendanceListDto>(listPath(scheduleId)).pipe(domainErrors());
  }

  /**
   * Anota la lista de una sesión; solo se puede una vez.
   *
   * @param scheduleId - Identificador de la sesión.
   * @param payload - Todas las inscripciones de la programación, presentes y ausentes.
   * @returns Observable con la lista anotada.
   * @throws {InvalidAttendanceEntriesError} Si faltan o sobran inscripciones o hay duplicados.
   * @throws {AttendanceForbiddenError} Si no es Disertante de la sesión ni tiene un rol de registro.
   * @throws {SessionCancelledError} Si la sesión o su programación están canceladas.
   * @throws {SessionNotStartedError} Si la sesión aún no comenzó.
   * @throws {AttendanceRecordingClosedError} Si terminó el plazo del Disertante.
   * @throws {AttendanceAlreadyRecordedError} Si la lista ya fue anotada.
   */
  recordList(scheduleId: number, payload: RecordAttendanceListDto): Observable<AttendanceListDto> {
    return this.http.post<AttendanceListDto>(listPath(scheduleId), payload).pipe(domainErrors());
  }

  /**
   * Corrige una lista ya anotada (solo Secretaría Distrital); el backend recalcula el Módulo
   * aprobado de los inscritos afectados.
   *
   * @param scheduleId - Identificador de la sesión.
   * @param payload - Entradas a corregir y motivo opcional.
   * @returns Observable con la lista actualizada.
   * @throws {InvalidAttendanceEntriesError} Si una inscripción es ajena, está duplicada o el motivo es largo.
   * @throws {NoAttendanceChangesError} Si ninguna entrada cambia su valor.
   * @throws {AttendanceForbiddenError} Si no es la Secretaría Distrital.
   * @throws {AttendanceNotRecordedError} Si la lista aún no fue anotada.
   */
  correctList(
    scheduleId: number,
    payload: CorrectAttendanceListDto,
  ): Observable<AttendanceListDto> {
    return this.http
      .post<AttendanceListDto>(`${listPath(scheduleId)}/corrections`, payload)
      .pipe(domainErrors());
  }

  /**
   * Obtiene el historial de correcciones de una sesión, de la más reciente a la más antigua.
   *
   * @param scheduleId - Identificador de la sesión.
   * @returns Observable con las correcciones; vacío si no hubo.
   * @throws {AttendanceForbiddenError} Si no puede leer la lista de la sesión.
   */
  listCorrections(scheduleId: number): Observable<readonly AttendanceCorrectionDto[]> {
    return this.http
      .get<readonly AttendanceCorrectionDto[]>(`${listPath(scheduleId)}/corrections`)
      .pipe(domainErrors());
  }
}
