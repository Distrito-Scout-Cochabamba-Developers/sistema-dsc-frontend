import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import { bookletDomainErrors } from '../booklet.errors';
import type {
  FinishReviewRequest,
  ReviewAssignmentDto,
  SubmissionDto,
} from '../booklet.models';

/** Consume la API de asignaciones de revisor y revisión de envíos. */
@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);

  /**
   * Lista las asignaciones de revisión del miembro de la Comisión Revisora autenticado.
   *
   * @returns Observable con las asignaciones del revisor.
   * @throws {BookletLeaderNotFoundError} Si la sesión no tiene un dirigente asociado.
   */
  getMyAssignments(): Observable<readonly ReviewAssignmentDto[]> {
    return this.http
      .get<readonly ReviewAssignmentDto[]>(apiUrl('/api/v1/me/review-assignments'))
      .pipe(bookletDomainErrors());
  }

  /**
   * Acepta una asignación de revisor pendiente.
   *
   * @param assignmentId - Identificador de la asignación.
   * @returns Observable con la asignación aceptada.
   */
  acceptAssignment(assignmentId: number): Observable<ReviewAssignmentDto> {
    return this.http
      .post<ReviewAssignmentDto>(apiUrl(`/api/v1/review-assignments/${assignmentId}/accept`), {})
      .pipe(bookletDomainErrors());
  }

  /**
   * Rechaza una asignación de revisor pendiente; el sistema busca otro candidato.
   *
   * @param assignmentId - Identificador de la asignación.
   * @returns Observable con la asignación rechazada.
   */
  rejectAssignment(assignmentId: number): Observable<ReviewAssignmentDto> {
    return this.http
      .post<ReviewAssignmentDto>(apiUrl(`/api/v1/review-assignments/${assignmentId}/reject`), {})
      .pipe(bookletDomainErrors());
  }

  /**
   * Registra el resultado y las observaciones por archivo de un envío en revisión.
   *
   * @param submissionId - Identificador del envío (`SubmissionDto.id`).
   * @param request - Resultado (`OBSERVED` o `APPROVED`) y observaciones no vacías por archivo.
   * @returns Observable con el envío actualizado tras la revisión.
   * @throws {BookletForbiddenError} Si la sesión ya no es el revisor asignado (403).
   */
  submitReview(submissionId: number, request: FinishReviewRequest): Observable<SubmissionDto> {
    const body: FinishReviewRequest = {
      result: request.result,
      observations: request.observations
        .map((item) => ({ submissionFileId: item.submissionFileId, text: item.text.trim() }))
        .filter((item) => item.text.length > 0),
    };
    return this.http
      .post<SubmissionDto>(apiUrl(`/api/v1/submissions/${submissionId}/review`), body)
      .pipe(bookletDomainErrors());
  }
}
