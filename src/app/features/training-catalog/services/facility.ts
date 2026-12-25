import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import type {
  FacilityApiDto,
  UpdatedFacilityApiDto,
  WriteFacilityDto,
} from '../training-catalog.models';

/** Cliente HTTP de los lugares donde se realizan las sesiones. */
@Injectable({ providedIn: 'root' })
export class FacilityService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('/api/v1/admin/facilities');

  /** Todos los lugares, también los desactivados. */
  list(): Observable<readonly FacilityApiDto[]> {
    return this.http.get<FacilityApiDto[]>(this.url, { params: { includeInactive: true } });
  }

  /**
   * Registra un lugar.
   *
   * @param body - Nombre y capacidad opcional.
   */
  create(body: WriteFacilityDto): Observable<FacilityApiDto> {
    return this.http.post<FacilityApiDto>(this.url, body);
  }

  /**
   * Edita, desactiva o reactiva un lugar.
   *
   * @param id - Identificador del lugar.
   * @param body - Datos completos; sin `isActive` conserva el estado.
   */
  update(id: number, body: WriteFacilityDto): Observable<UpdatedFacilityApiDto> {
    return this.http.put<UpdatedFacilityApiDto>(`${this.url}/${id}`, body);
  }

  /**
   * Elimina un lugar que nunca se usó.
   *
   * @param id - Identificador del lugar.
   */
  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
