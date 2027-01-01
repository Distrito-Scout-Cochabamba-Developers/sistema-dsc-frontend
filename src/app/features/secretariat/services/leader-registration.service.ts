import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';
import type { RoverProgramming } from '@shared/components/rover-programmings';

import type { LeaderData } from '../leader-fields';

/** Carnet de Identidad con el complemento que lo desambigua, si hace falta. */
export interface CiQuery {
  readonly ci: string;
  readonly extension: string | null;
}

/** Persona encontrada por Carnet de Identidad. */
export interface RegisteredPerson {
  readonly personId: number;
  readonly firstName: string;
  readonly lastName: string;
  /** Primer nombre y primer apellido guardados, los que edita el formulario de alta. */
  readonly registeredFirstName: string | null;
  readonly registeredLastName: string | null;
  readonly phone: string;
  readonly extension: string;
}

/** Persona que puede promoverse y las participaciones que conservará. */
export interface PromotionCandidate {
  readonly person: RegisteredPerson;
  readonly programmings: readonly RoverProgramming[];
}

/** Resultado del alta: la cuenta ya existe aunque el correo quede pendiente. */
export interface LeaderRegistrationResult {
  readonly invitationId: number;
  readonly invitation: 'SENT' | 'PENDING';
}

const PARTICIPANTS = '/api/v1/secretariat/participants';

/** Consume la API de promoción de Rover y alta de dirigentes de Secretaría. */
@Injectable({ providedIn: 'root' })
export class LeaderRegistrationService {
  private readonly http = inject(HttpClient);

  /**
   * Consulta si la persona puede promoverse de Rover a dirigente.
   *
   * @param query - Identidad buscada; viaja en el cuerpo, nunca en la URL.
   * @returns Persona con sus participaciones; falla con el motivo si no es elegible.
   */
  findCandidate(query: CiQuery): Observable<PromotionCandidate> {
    return this.http.post<PromotionCandidate>(apiUrl(`${PARTICIPANTS}/promotion-candidate`), query);
  }

  /**
   * Busca a una persona registrada, sea o no elegible para la promoción.
   *
   * @param query - Identidad buscada.
   * @returns Persona encontrada.
   */
  findPerson(query: CiQuery): Observable<RegisteredPerson> {
    return this.http.post<RegisteredPerson>(apiUrl(`${PARTICIPANTS}/lookup`), query);
  }

  /**
   * Promueve a dirigente a una persona que participó como Rover sin cuenta.
   *
   * @param personId - Persona consultada con {@link findCandidate}.
   * @param query - Identidad que el servidor vuelve a verificar.
   * @param leader - Datos obligatorios del dirigente.
   * @returns Resultado del alta y del envío de la invitación.
   */
  promote(
    personId: number,
    query: CiQuery,
    leader: LeaderData,
  ): Observable<LeaderRegistrationResult> {
    return this.http.post<LeaderRegistrationResult>(
      apiUrl(`${PARTICIPANTS}/${personId}/promotion`),
      { ...query, ...leader },
    );
  }

  /**
   * Registra a un dirigente sin participaciones como Rover.
   *
   * @param personId - Persona ya registrada, o `null` si es nueva.
   * @param query - Identidad que el servidor vuelve a verificar.
   * @param leader - Datos obligatorios del dirigente.
   * @returns Resultado del alta y del envío de la invitación.
   */
  register(
    personId: number | null,
    query: CiQuery,
    leader: LeaderData,
  ): Observable<LeaderRegistrationResult> {
    const params: Record<string, number> = personId === null ? {} : { personId };
    return this.http.post<LeaderRegistrationResult>(
      apiUrl(`${PARTICIPANTS}/leaders`),
      { ...query, ...leader },
      { params },
    );
  }

  /**
   * Reintenta el correo de una invitación pendiente; no repite el alta.
   *
   * @param invitationId - Invitación devuelta por el alta.
   * @returns Observable que completa cuando el correo se envía.
   */
  retryInvitation(invitationId: number): Observable<unknown> {
    return this.http.post(
      apiUrl(`/api/v1/secretariat/invitations/standalone/${invitationId}/retry`),
      null,
    );
  }
}
