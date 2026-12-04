import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, OperatorFunction, catchError, throwError } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import type {
  BranchDto,
  BranchHistoryDto,
  BranchRecordDto,
  ScoutGroupDto,
  ScoutPositionDto,
  WriteBranchRecordDto,
} from '../branch-history.models';
import { toBranchHistoryError } from '../branch-history.errors';

const HISTORY_PATH = '/api/v1/me/branch-history';

/** Relanza los errores HTTP del contrato como errores de dominio del historial de rama. */
function domainErrors<T>(): OperatorFunction<T, T> {
  return catchError((error: unknown) => throwError(() => toBranchHistoryError(error)));
}

/**
 * Consume la API del historial de rama del dirigente autenticado ("mi historial").
 *
 * @remarks
 * El dueño es implícito en el JWT (`/me`); no hay forma de pedir el historial de otra persona.
 */
@Injectable({ providedIn: 'root' })
export class BranchHistoryService {
  private readonly http = inject(HttpClient);

  /**
   * Obtiene el historial de rama y la rama actual del dirigente autenticado.
   *
   * @returns Observable con la rama actual y los registros.
   * @throws {BranchRecordForbiddenError} Si la sesión no corresponde a una persona.
   */
  getMyHistory(): Observable<BranchHistoryDto> {
    return this.http.get<BranchHistoryDto>(apiUrl(HISTORY_PATH)).pipe(domainErrors());
  }

  /**
   * Agrega un registro al historial propio.
   *
   * @param payload - Grupo scout, rama, cargo, fechas y si es principal.
   * @returns Observable con el registro creado.
   * @throws {InvalidBranchRecordDatesError} Si las fechas no cumplen las reglas.
   * @throws {CurrentPrimaryBranchExistsError} Si ya hay un registro principal vigente.
   */
  createRecord(payload: WriteBranchRecordDto): Observable<BranchRecordDto> {
    return this.http.post<BranchRecordDto>(apiUrl(HISTORY_PATH), payload).pipe(domainErrors());
  }

  /**
   * Corrige un registro propio.
   *
   * @param id - Identificador del registro.
   * @param payload - Datos completos corregidos.
   * @returns Observable con el registro actualizado.
   * @throws {InvalidBranchRecordDatesError} Si las fechas no cumplen las reglas.
   * @throws {CurrentPrimaryBranchExistsError} Si ya hay otro registro principal vigente.
   * @throws {BranchRecordForbiddenError} Si el registro pertenece a otra persona.
   */
  updateRecord(id: number, payload: WriteBranchRecordDto): Observable<BranchRecordDto> {
    return this.http
      .put<BranchRecordDto>(apiUrl(`${HISTORY_PATH}/${id}`), payload)
      .pipe(domainErrors());
  }

  /**
   * Cierra un registro vigente propio; cambiar de rama es cerrar el actual y crear uno nuevo.
   *
   * @param id - Identificador del registro.
   * @param endDate - Fecha de fin (`yyyy-MM-dd`), no anterior al inicio ni futura.
   * @returns Observable con el registro cerrado.
   * @throws {InvalidBranchRecordDatesError} Si la fecha de fin no cumple las reglas.
   * @throws {BranchRecordForbiddenError} Si el registro pertenece a otra persona.
   */
  closeRecord(id: number, endDate: string): Observable<BranchRecordDto> {
    return this.http
      .post<BranchRecordDto>(apiUrl(`${HISTORY_PATH}/${id}/close`), { endDate })
      .pipe(domainErrors());
  }

  /**
   * Lista los grupos scout activos, ordenados por nombre.
   *
   * @returns Observable con el catálogo de grupos scout.
   */
  listScoutGroups(): Observable<readonly ScoutGroupDto[]> {
    return this.http.get<readonly ScoutGroupDto[]>(apiUrl('/api/v1/scout-groups'));
  }

  /**
   * Lista las ramas con su código estable.
   *
   * @returns Observable con el catálogo de ramas.
   */
  listBranches(): Observable<readonly BranchDto[]> {
    return this.http.get<readonly BranchDto[]>(apiUrl('/api/v1/branches'));
  }

  /**
   * Lista los cargos del catálogo.
   *
   * @returns Observable con el catálogo de cargos.
   */
  listScoutPositions(): Observable<readonly ScoutPositionDto[]> {
    return this.http.get<readonly ScoutPositionDto[]>(apiUrl('/api/v1/scout-positions'));
  }
}
