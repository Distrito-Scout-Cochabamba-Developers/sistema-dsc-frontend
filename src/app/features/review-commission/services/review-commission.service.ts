import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import type { CommissionCandidateDto, MembershipDto } from '../review-commission.models';

const BASE_URL = '/api/v1/review-commission';

/** Consume la API de la Comisión Revisora: miembros, invitaciones y bajas. */
@Injectable({ providedIn: 'root' })
export class ReviewCommissionService {
  private readonly http = inject(HttpClient);

  /** Lista miembros e invitaciones en cualquier estado; solo para los roles de supervisión. */
  getMembers(): Observable<readonly MembershipDto[]> {
    return this.http.get<readonly MembershipDto[]>(apiUrl(`${BASE_URL}/members`));
  }

  /**
   * Lista los dirigentes que se pueden invitar; solo para el Responsable de Formación Distrital.
   *
   * @param search - Nombre a buscar; vacío devuelve todos.
   */
  searchCandidates(search = ''): Observable<readonly CommissionCandidateDto[]> {
    const text = search.trim();
    const params = text ? new HttpParams().set('search', text) : new HttpParams();
    return this.http.get<readonly CommissionCandidateDto[]>(apiUrl(`${BASE_URL}/candidates`), {
      params,
    });
  }

  /**
   * Invita a un dirigente. La API responde 400 si no es elegible y 409 si ya es miembro o tiene
   * una invitación pendiente.
   *
   * @param personId - Dirigente invitado.
   */
  invite(personId: number): Observable<MembershipDto> {
    return this.http.post<MembershipDto>(apiUrl(`${BASE_URL}/invitations`), { personId });
  }

  /**
   * Da de baja a un miembro; la API reasigna sus revisiones en curso. Responde 409 si ya no es miembro.
   *
   * @param membershipId - Membresía aceptada.
   * @param reason - Motivo opcional; vacío no se envía.
   */
  remove(membershipId: number, reason = ''): Observable<MembershipDto> {
    return this.http.post<MembershipDto>(
      apiUrl(`${BASE_URL}/members/${membershipId}/remove`),
      reason ? { reason } : {},
    );
  }

  /** Lista las invitaciones pendientes del dirigente autenticado. */
  getMyInvitations(): Observable<readonly MembershipDto[]> {
    return this.http.get<readonly MembershipDto[]>(apiUrl('/api/v1/me/review-commission/invitations'));
  }

  /**
   * Responde una invitación propia. La API responde 409 si venció o ya fue respondida.
   *
   * @param invitationId - Invitación pendiente.
   * @param answer - Respuesta del invitado.
   */
  respond(invitationId: number, answer: 'accept' | 'reject'): Observable<MembershipDto> {
    return this.http.post<MembershipDto>(
      apiUrl(`${BASE_URL}/invitations/${invitationId}/${answer}`),
      null,
    );
  }
}
