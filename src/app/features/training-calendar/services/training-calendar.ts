/**
 * Calendario de programaciones e inscripción digital.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import type {
  CalendarEnrollmentApiDto,
  CalendarSessionApiDto,
} from '../training-calendar.models';

const SESSIONS_PATH = '/api/v1/calendar/sessions';

@Injectable({ providedIn: 'root' })
export class TrainingCalendarService {
  private readonly http = inject(HttpClient);

  /**
   * Lista programaciones en un rango. Sin `from`/`to` devuelve el set completo.
   *
   * @param range - Filtro opcional ISO `YYYY-MM-DD`.
   */
  listSessions(range?: {
    readonly from?: string;
    readonly to?: string;
  }): Observable<readonly CalendarSessionApiDto[]> {
    const params: Record<string, string> = {};
    if (range?.from) {
      params['from'] = range.from;
    }
    if (range?.to) {
      params['to'] = range.to;
    }

    return this.http.get<CalendarSessionApiDto[]>(apiUrl(SESSIONS_PATH), { params });
  }

  /**
   * Inscribe al usuario autenticado. 409 si el cupo se agotó.
   *
   * @param sessionId - Identificador de la programación.
   */
  enroll(sessionId: number): Observable<CalendarEnrollmentApiDto> {
    return this.http.post<CalendarEnrollmentApiDto>(
      apiUrl(`${SESSIONS_PATH}/${sessionId}/enrollments`),
      {},
    );
  }

  /**
   * Cancela la inscripción propia. 404 si no hay inscripción; 409 si ya no se puede cancelar.
   *
   * @param sessionId - Identificador de la programación.
   * @returns La programación actualizada.
   */
  cancelEnrollment(sessionId: number): Observable<CalendarSessionApiDto> {
    return this.http.delete<CalendarSessionApiDto>(
      apiUrl(`${SESSIONS_PATH}/${sessionId}/enrollments/me`),
    );
  }
}
