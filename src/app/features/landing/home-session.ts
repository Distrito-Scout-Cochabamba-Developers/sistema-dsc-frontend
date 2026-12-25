import { formatDateTimeRange } from '@shared/utils/format-date';

import type { HomeSession } from './home.models';

/** Situación de una programación para la persona que la ve. */
export type HomeSessionState = 'enrolled' | 'open' | 'full' | 'closed';

/** Grupo de la portada en el que se muestra una programación. */
export type HomeSessionGroup = 'enrolled' | 'other';

/**
 * Situación de una programación según lo que informa el servidor.
 *
 * @param session - Programación.
 */
export function sessionState(session: HomeSession): HomeSessionState {
  if (session.isEnrolled) {
    return 'enrolled';
  }
  if (session.isEnrollmentOpen) {
    return 'open';
  }
  return session.status === 'FULL' || session.remainingSeats === 0 ? 'full' : 'closed';
}

/**
 * Fecha y horario de cada sesión de una programación, en orden.
 *
 * @param session - Programación.
 */
export function sessionDates(session: HomeSession): readonly string[] {
  const schedules = session.schedules?.length ? session.schedules : [session];
  return schedules.map(({ startsAt, endsAt }) => formatDateTimeRange(startsAt, endsAt, 'long'));
}

/**
 * Elige las programaciones de la portada: todas las inscritas y, después, un máximo de las demás
 * por fecha. Si las demás no caben, quedan fuera primero las que no admiten inscripción.
 *
 * @param sessions - Programaciones, de la más cercana a la más lejana.
 * @param max - Máximo de programaciones sin inscripción previa.
 * @param pinned - Grupo de las programaciones que se inscribieron o cancelaron desde aquí, para que
 * conserven su lugar.
 */
export function homeSessions(
  sessions: readonly HomeSession[],
  max: number,
  pinned: ReadonlyMap<number, HomeSessionGroup>,
): readonly HomeSession[] {
  const isMine = (session: HomeSession) =>
    (pinned.get(session.id) ?? (session.isEnrolled ? 'enrolled' : 'other')) === 'enrolled';
  const comesFirst = (session: HomeSession) =>
    pinned.has(session.id) || sessionState(session) === 'open';

  const others = sessions.filter((session) => !isMine(session));
  const kept = new Set(
    [...others.filter(comesFirst), ...others.filter((session) => !comesFirst(session))].slice(
      0,
      max,
    ),
  );
  return [...sessions.filter(isMine), ...others.filter((session) => kept.has(session))];
}
