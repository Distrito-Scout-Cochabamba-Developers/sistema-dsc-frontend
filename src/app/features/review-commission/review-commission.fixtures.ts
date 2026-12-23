import type { MembershipChangeDto, MembershipDto } from './review-commission.models';

const MANAGER = { personId: 1, fullName: 'Marta Ríos' };
const DAY_MS = 24 * 60 * 60 * 1000;

/** Fecha ISO a `days` días de hoy. */
function daysFromNow(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

function membership(
  id: number,
  fullName: string,
  invitedDaysAgo: number,
  answer?: MembershipChangeDto,
): MembershipDto {
  const invitedAt = daysFromNow(-invitedDaysAgo);
  const invitation: MembershipChangeDto = {
    status: 'PENDING',
    changedBy: MANAGER,
    changedAt: invitedAt,
  };
  return {
    id,
    person: { personId: id * 10, fullName },
    status: answer?.status ?? 'PENDING',
    invitedAt,
    expiresAt: daysFromNow(7 - invitedDaysAgo),
    changes: answer ? [invitation, answer] : [invitation],
  };
}

/** Miembro de la Comisión Revisora (datos de prueba). */
export const MEMBER = membership(1, 'Luis Paz', 30, {
  status: 'ACCEPTED',
  changedBy: { personId: 10, fullName: 'Luis Paz' },
  changedAt: daysFromNow(-28),
});

/** Invitación pendiente y vigente (datos de prueba). */
export const PENDING_INVITATION = membership(2, 'Rita Paz', 2);

/** Invitación cuyo plazo terminó y que el proceso diario no cerró (datos de prueba). */
export const OVERDUE_INVITATION = membership(3, 'Iván Soto', 8);

/** Miembro dado de baja con motivo (datos de prueba). */
export const REMOVED_MEMBER = membership(4, 'Eva Luna', 60, {
  status: 'REMOVED',
  changedBy: MANAGER,
  changedAt: daysFromNow(-5),
  reason: 'Cambio de distrito',
});
