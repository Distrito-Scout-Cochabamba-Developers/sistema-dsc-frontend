/** Persona en la API de la Comisión Revisora. */
export interface CommissionPersonDto {
  readonly personId: number;
  readonly fullName: string;
}

/** Dirigente que puede ser invitado (`GET /api/v1/review-commission/candidates`). */
export interface CommissionCandidateDto extends CommissionPersonDto {
  /** Grupo scout; se omite si no tiene uno vigente. */
  readonly scoutGroup?: string | null;
}

/** Estado de una invitación y, si se aceptó, de la membresía. */
export type MembershipStatus =
  'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED' | 'REMOVED';

/** Cambio de estado de una membresía. */
export interface MembershipChangeDto {
  readonly status: MembershipStatus;
  /** Quién hizo el cambio; sin valor cuando la invitación venció sola. */
  readonly changedBy?: CommissionPersonDto | null;
  readonly changedAt: string;
  readonly reason?: string | null;
}

/** Invitación a la Comisión Revisora; cada nueva invitación a la misma persona es otro registro. */
export interface MembershipDto {
  readonly id: number;
  readonly person: CommissionPersonDto;
  readonly status: MembershipStatus;
  readonly invitedAt: string;
  readonly expiresAt: string;
  /** Historial en orden cronológico, desde la invitación. */
  readonly changes: readonly MembershipChangeDto[];
}

/**
 * Estado de la membresía en un momento dado: una invitación pendiente cuyo plazo terminó ya está
 * vencida, aunque el proceso diario todavía no la haya cerrado.
 *
 * @param membership - Invitación o membresía.
 * @param now - Momento en milisegundos.
 */
export function effectiveStatus(membership: MembershipDto, now = Date.now()): MembershipStatus {
  return membership.status === 'PENDING' && now >= Date.parse(membership.expiresAt)
    ? 'EXPIRED'
    : membership.status;
}
