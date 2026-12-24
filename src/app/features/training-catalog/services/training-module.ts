/**
 * Servicio del catálogo de módulos administrativo (`/api/v1/admin/modules`).
 * Requiere JWT con rol ADMIN o DISTRICT_SECRETARY (el interceptor adjunta Bearer).
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { apiUrl } from '@core/utils/api-url.utils';

import type {
  AdminModuleSessionApiDto,
  CancelTrainingModuleSessionDto,
  CatalogTrainingLineDto,
  FacilityApiDto,
  InternalInstructorCandidateApiDto,
  WriteTrainingModuleDto,
  UpdatedTrainingModuleApiDto,
  WriteTrainingModuleSessionDto,
} from '../training-catalog.models';

@Injectable({ providedIn: 'root' })
export class TrainingModuleService {
  private readonly http = inject(HttpClient);

  /**
   * Lista el catálogo de módulos (`GET /api/v1/admin/modules`).
   */
  list(): Observable<readonly TrainingModuleApiDto[]> {
    return this.http.get<TrainingModuleApiDto[]>(apiUrl('/api/v1/admin/modules'));
  }

  /**
   * Líneas de formación (`GET /api/v1/admin/training-lines`).
   */
  listLines(): Observable<readonly CatalogTrainingLineDto[]> {
    return this.http.get<CatalogTrainingLineDto[]>(apiUrl('/api/v1/admin/training-lines'));
  }

  /**
   * Sedes activas disponibles para programar sesiones (`GET /api/v1/admin/facilities`).
   */
  listFacilities(): Observable<readonly FacilityApiDto[]> {
    return this.http.get<FacilityApiDto[]>(apiUrl('/api/v1/admin/facilities'));
  }

  /**
   * Alta (`POST /api/v1/admin/modules`).
   *
   * @param body - Nombre, descripción y códigos de línea.
   */
  create(body: WriteTrainingModuleDto): Observable<TrainingModuleApiDto> {
    return this.http.post<TrainingModuleApiDto>(apiUrl('/api/v1/admin/modules'), body);
  }

  /**
   * Edición (`PUT /api/v1/admin/modules/{id}`).
   *
   * @param id - Identificador del módulo.
   * @param body - Nombre, descripción y líneas.
   */
  update(id: number, body: WriteTrainingModuleDto): Observable<UpdatedTrainingModuleApiDto> {
    return this.http.put<UpdatedTrainingModuleApiDto>(apiUrl(`/api/v1/admin/modules/${id}`), body);
  }

  /**
   * Baja (`DELETE /api/v1/admin/modules/{id}`).
   *
   * @param id - Identificador del módulo.
   */
  remove(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/api/v1/admin/modules/${id}`));
  }

  /**
   * Busca dirigentes con cuenta activa para asignar como disertante interno
   * (`GET /api/v1/admin/instructors/candidates`).
   *
   * @param search - Texto de filtro opcional por nombre, apellidos, CI o correo.
   */
  searchInstructorCandidates(
    search?: string,
  ): Observable<readonly InternalInstructorCandidateApiDto[]> {
    const trimmed = search?.trim();
    const params: Record<string, string> = trimmed ? { search: trimmed } : {};
    return this.http.get<InternalInstructorCandidateApiDto[]>(
      apiUrl('/api/v1/admin/instructors/candidates'),
      { params },
    );
  }

  /**
   * Abre una programación con fecha y horas (`POST .../modules/{id}/sessions`).
   *
   * @param moduleId - Módulo del catálogo de módulos.
   * @param body - Horarios, disertantes y estado de inscripción.
   */
  createSession(
    moduleId: number,
    body: WriteTrainingModuleSessionDto,
  ): Observable<unknown> {
    return this.http.post(apiUrl(`/api/v1/admin/modules/${moduleId}/sessions`), body);
  }

  /**
   * Lista las programaciones administrativas (`GET /api/v1/admin/sessions`).
   *
   * @param moduleId - Filtro opcional por módulo.
   */
  listSessions(moduleId?: number): Observable<readonly AdminModuleSessionApiDto[]> {
    const params: Record<string, string> =
      moduleId !== undefined ? { moduleId: String(moduleId) } : {};
    return this.http.get<AdminModuleSessionApiDto[]>(apiUrl('/api/v1/admin/sessions'), { params });
  }

  /**
   * Actualiza una programación existente (`PUT /api/v1/admin/sessions/{id}`).
   *
   * @param sessionId - Identificador de la programación.
   * @param body - Horarios, lugar, cupo y disertantes actualizados.
   */
  updateSession(
    sessionId: number,
    body: WriteTrainingModuleSessionDto,
  ): Observable<AdminModuleSessionApiDto> {
    return this.http.put<AdminModuleSessionApiDto>(
      apiUrl(`/api/v1/admin/sessions/${sessionId}`),
      body,
    );
  }

  /**
   * Cancela una sola sesión (`POST /api/v1/admin/sessions/{id}/schedules/{scheduleId}/cancel`).
   *
   * @param sessionId - Identificador de la programación.
   * @param scheduleId - Identificador de la sesión.
   * @param reason - Motivo opcional (máx. 255 caracteres).
   */
  cancelSchedule(
    sessionId: number,
    scheduleId: number,
    reason?: string,
  ): Observable<AdminModuleSessionApiDto> {
    const trimmed = reason?.trim();
    const body: CancelTrainingModuleSessionDto = trimmed ? { reason: trimmed } : {};
    return this.http.post<AdminModuleSessionApiDto>(
      apiUrl(`/api/v1/admin/sessions/${sessionId}/schedules/${scheduleId}/cancel`),
      body,
    );
  }

  /**
   * Cancela una programación activa (`POST /api/v1/admin/sessions/{id}/cancel`).
   *
   * @param sessionId - Identificador de la programación.
   * @param reason - Motivo opcional de cancelación (máx. 255 caracteres).
   */
  cancelSession(sessionId: number, reason?: string): Observable<AdminModuleSessionApiDto> {
    const trimmed = reason?.trim();
    const body: CancelTrainingModuleSessionDto = trimmed ? { reason: trimmed } : {};
    return this.http.post<AdminModuleSessionApiDto>(
      apiUrl(`/api/v1/admin/sessions/${sessionId}/cancel`),
      body,
    );
  }
}
