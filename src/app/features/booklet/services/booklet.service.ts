import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import { bookletDomainErrors } from '../booklet.errors';
import type {
  AdvisoryDto,
  BookletDetailDto,
  BookletDto,
  BookletTrackingDto,
  BookletTrackingFilters,
  ConfirmLevelsRequest,
  ConfirmLevelsResponseDto,
  MyAdvisoryDto,
  MyBookletsDto,
  PendingLevelConfirmationDto,
  ReassignReviewerRequest,
  ReviewerCandidateDto,
  TrainingAdvisorDto,
} from '../booklet.models';

/** Consume la API del cuadernillo y sus vínculos de asesoría. */
@Injectable({ providedIn: 'root' })
export class BookletService {
  private readonly http = inject(HttpClient);

  /** Consulta los revisores elegibles según la API. */
  getReviewerCandidates(id: number): Observable<readonly ReviewerCandidateDto[]> {
    return this.http
      .get<readonly ReviewerCandidateDto[]>(apiUrl(`/api/v1/booklets/${id}/reviewer-candidates`))
      .pipe(bookletDomainErrors());
  }

  /** Solicita una asignación manual con comprobación de concurrencia. */
  reassignReviewer(id: number, request: ReassignReviewerRequest): Observable<BookletDto> {
    return this.http
      .post<BookletDto>(apiUrl(`/api/v1/booklets/${id}/reviewer`), request)
      .pipe(bookletDomainErrors());
  }

  /** Cierra el cuadernillo y registra el motivo obligatorio. */
  markNotApproved(id: number, reason: string): Observable<BookletDto> {
    return this.http
      .post<BookletDto>(apiUrl(`/api/v1/booklets/${id}/not-approved`), { reason })
      .pipe(bookletDomainErrors());
  }

  /**
   * Obtiene los cuadernillos del dirigente autenticado y si puede iniciar otro.
   *
   * @returns Observable con el nivel que corresponde y los cuadernillos.
   * @throws {BookletForbiddenError} Si la sesión no tiene un dirigente asociado.
   */
  getMyBooklets(): Observable<MyBookletsDto> {
    return this.http.get<MyBookletsDto>(apiUrl('/api/v1/me/booklets')).pipe(bookletDomainErrors());
  }

  /**
   * Obtiene un cuadernillo; para su dirigente, su asesor, su revisor y los roles de supervisión.
   *
   * @param id - Identificador del cuadernillo.
   * @returns Observable con el cuadernillo.
   * @throws {BookletForbiddenError} Si la sesión no puede verlo.
   */
  getBooklet(id: number): Observable<BookletDto> {
    return this.http.get<BookletDto>(apiUrl(`/api/v1/booklets/${id}`)).pipe(bookletDomainErrors());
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
      .pipe(bookletDomainErrors());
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
      .pipe(bookletDomainErrors());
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
      .pipe(bookletDomainErrors());
  }

  /**
   * Lista las solicitudes de asesoría y vínculos del Asesor Personal de Formación autenticado.
   *
   * @returns Observable con las asesorías del asesor.
   */
  getMyAdvisories(): Observable<readonly MyAdvisoryDto[]> {
    return this.http
      .get<readonly MyAdvisoryDto[]>(apiUrl('/api/v1/me/advisories'))
      .pipe(bookletDomainErrors());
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
      .pipe(bookletDomainErrors());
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
      .pipe(bookletDomainErrors());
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
      .pipe(bookletDomainErrors());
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
      .pipe(bookletDomainErrors());
  }

  /**
   * Consulta el panel de seguimiento de cuadernillos con filtros opcionales combinables y opciones
   * sin filtrar para supervisión.
   *
   * @param filters - Filtros opcionales (`status`, `levelCode`, `branchCode`, `scoutGroupId`,
   * `advisorPersonId`, `reviewerPersonId`, `alert`).
   * @returns Observable con las filas filtradas y las opciones disponibles.
   * @throws {BookletForbiddenError} Si la sesión no tiene rol de supervisión.
   */
  getTracking(filters: BookletTrackingFilters = {}): Observable<BookletTrackingDto> {
    let params = new HttpParams();
    const entries: readonly [string, string | number | undefined][] = [
      ['status', filters.status],
      ['levelCode', filters.levelCode],
      ['branchCode', filters.branchCode],
      ['scoutGroupId', filters.scoutGroupId],
      ['advisorPersonId', filters.advisorPersonId],
      ['reviewerPersonId', filters.reviewerPersonId],
      ['alert', filters.alert],
    ];
    for (const [key, raw] of entries) {
      const value = raw === undefined ? '' : String(raw).trim();
      if (value.length > 0) {
        params = params.set(key, value);
      }
    }
    return this.http
      .get<BookletTrackingDto>(apiUrl('/api/v1/booklets/tracking'), { params })
      .pipe(bookletDomainErrors());
  }

  /**
   * Obtiene el detalle completo de un cuadernillo para supervisión: cuadernillo, envíos, vínculos
   * de asesoría y asignaciones de revisor con su historial.
   *
   * @param id - Identificador del cuadernillo.
   * @returns Observable con el detalle completo del cuadernillo.
   * @throws {BookletNotFoundError} Si el cuadernillo no existe.
   * @throws {BookletForbiddenError} Si la sesión no tiene rol de supervisión.
   */
  getBookletDetail(id: number): Observable<BookletDetailDto> {
    return this.http
      .get<BookletDetailDto>(apiUrl(`/api/v1/booklets/${id}/detail`))
      .pipe(bookletDomainErrors());
  }

  /**
   * Lista los cuadernillos con tercer envío aprobado pendientes de confirmación de nivel.
   * Solo el Responsable de Formación Distrital tiene acceso.
   *
   * @returns Observable con los cuadernillos pendientes y su cotejo guardado.
   * @throws {BookletForbiddenError} Si la sesión no tiene rol `DISTRICT_TRAINING_MANAGER`.
   */
  getPendingLevelConfirmations(): Observable<readonly PendingLevelConfirmationDto[]> {
    return this.http
      .get<readonly PendingLevelConfirmationDto[]>(apiUrl('/api/v1/level-confirmations/pending'))
      .pipe(bookletDomainErrors());
  }

  /**
   * Confirma niveles por lotes de forma atómica; los cuadernillos en `NOT_YET` siguen pendientes.
   *
   * @param request - Decisiones por cuadernillo (`CONFIRM` o `NOT_YET`).
   * @returns Observable con los identificadores confirmados y los que siguen pendientes.
   * @throws {LevelConfirmationNotPendingError} Si algún cuadernillo dejó de estar pendiente (409).
   * @throws {BookletForbiddenError} Si la sesión no tiene rol `DISTRICT_TRAINING_MANAGER`.
   */
  confirmLevels(request: ConfirmLevelsRequest): Observable<ConfirmLevelsResponseDto> {
    return this.http
      .post<ConfirmLevelsResponseDto>(apiUrl('/api/v1/level-confirmations'), request)
      .pipe(bookletDomainErrors());
  }
}
