import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, OperatorFunction, catchError, throwError } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import { toBookletError } from '../booklet.errors';
import type { AdvisoryDto, BookletDto, MyBookletsDto, TrainingAdvisorDto } from '../booklet.models';

/** Relanza los errores HTTP del contrato como errores de dominio del cuadernillo. */
function domainErrors<T>(): OperatorFunction<T, T> {
  return catchError((error: unknown) => throwError(() => toBookletError(error)));
}

/** Consume la API del cuadernillo y sus vínculos de asesoría. */
@Injectable({ providedIn: 'root' })
export class BookletService {
  private readonly http = inject(HttpClient);

  /**
   * Obtiene los cuadernillos del dirigente autenticado y si puede iniciar otro.
   *
   * @returns Observable con el nivel que corresponde y los cuadernillos.
   * @throws {BookletForbiddenError} Si la sesión no tiene un dirigente asociado.
   */
  getMyBooklets(): Observable<MyBookletsDto> {
    return this.http.get<MyBookletsDto>(apiUrl('/api/v1/me/booklets')).pipe(domainErrors());
  }

  /**
   * Obtiene un cuadernillo; para su dirigente, su asesor, su revisor y los roles de supervisión.
   *
   * @param id - Identificador del cuadernillo.
   * @returns Observable con el cuadernillo.
   * @throws {BookletForbiddenError} Si la sesión no puede verlo.
   */
  getBooklet(id: number): Observable<BookletDto> {
    return this.http.get<BookletDto>(apiUrl(`/api/v1/booklets/${id}`)).pipe(domainErrors());
  }

  /**
   * Lista los Asesores Personales de Formación elegibles, sin el propio dirigente.
   *
   * @param search - Nombre a buscar; vacío devuelve todos.
   * @returns Observable con los asesores elegibles.
   * @throws {BookletForbiddenError} Si la sesión no tiene un dirigente asociado.
   */
  searchAdvisors(search = ''): Observable<readonly TrainingAdvisorDto[]> {
    const text = search.trim();
    const params = text ? new HttpParams().set('search', text) : new HttpParams();
    return this.http
      .get<readonly TrainingAdvisorDto[]>(apiUrl('/api/v1/training-advisors'), { params })
      .pipe(domainErrors());
  }

  /**
   * Inicia un cuadernillo y envía la solicitud de asesoría. El nivel lo decide el sistema.
   *
   * @param advisorPersonId - Asesor Personal de Formación elegido.
   * @returns Observable con el cuadernillo creado, a la espera del asesor.
   * @throws {BookletStartBlockedError} Si el dirigente no puede iniciar un cuadernillo.
   * @throws {SelfAdvisoryError} Si el dirigente se eligió a sí mismo.
   */
  startBooklet(advisorPersonId: number): Observable<BookletDto> {
    return this.http
      .post<BookletDto>(apiUrl('/api/v1/me/booklets'), { advisorPersonId })
      .pipe(domainErrors());
  }

  /**
   * Elige otro Asesor Personal de Formación para un cuadernillo sin vínculo activo.
   *
   * @param bookletId - Identificador del cuadernillo.
   * @param advisorPersonId - Asesor Personal de Formación elegido.
   * @returns Observable con la nueva solicitud de asesoría.
   */
  chooseAdvisor(bookletId: number, advisorPersonId: number): Observable<AdvisoryDto> {
    return this.http
      .post<AdvisoryDto>(apiUrl(`/api/v1/booklets/${bookletId}/advisories`), { advisorPersonId })
      .pipe(domainErrors());
  }

  /**
   * Lista las solicitudes de asesoría y vínculos del Asesor Personal de Formación autenticado.
   *
   * @returns Observable con las asesorías del asesor.
   */
  getMyAdvisories(): Observable<readonly AdvisoryDto[]> {
    return this.http
      .get<readonly AdvisoryDto[]>(apiUrl('/api/v1/me/advisories'))
      .pipe(domainErrors());
  }

  /**
   * Acepta una solicitud de asesoría pendiente.
   *
   * @param advisoryId - Identificador del vínculo solicitado.
   * @returns Observable con el vínculo aceptado.
   */
  acceptAdvisory(advisoryId: number): Observable<AdvisoryDto> {
    return this.http
      .post<AdvisoryDto>(apiUrl(`/api/v1/advisories/${advisoryId}/accept`), {})
      .pipe(domainErrors());
  }

  /**
   * Rechaza una solicitud de asesoría pendiente.
   *
   * @param advisoryId - Identificador del vínculo solicitado.
   * @returns Observable con el vínculo rechazado.
   */
  rejectAdvisory(advisoryId: number): Observable<AdvisoryDto> {
    return this.http
      .post<AdvisoryDto>(apiUrl(`/api/v1/advisories/${advisoryId}/reject`), {})
      .pipe(domainErrors());
  }

  /**
   * Termina un vínculo de asesoría activo con motivo opcional.
   *
   * @param advisoryId - Identificador del vínculo activo.
   * @param reason - Motivo opcional; si está vacío no se envía.
   * @returns Observable con el vínculo terminado.
   */
  terminateAdvisory(advisoryId: number, reason?: string): Observable<AdvisoryDto> {
    const trimmed = reason?.trim();
    const body = trimmed ? { reason: trimmed } : {};
    return this.http
      .post<AdvisoryDto>(apiUrl(`/api/v1/advisories/${advisoryId}/terminate`), body)
      .pipe(domainErrors());
  }

  /**
   * Lista los vínculos de asesoría con su historial para supervisión.
   *
   * @param bookletId - Cuadernillo opcional para filtrar.
   * @returns Observable con los vínculos y sus cambios.
   */
  getAdvisories(bookletId?: number): Observable<readonly AdvisoryDto[]> {
    const params =
      bookletId !== undefined
        ? new HttpParams().set('bookletId', String(bookletId))
        : new HttpParams();
    return this.http
      .get<readonly AdvisoryDto[]>(apiUrl('/api/v1/advisories'), { params })
      .pipe(domainErrors());
  }
}
