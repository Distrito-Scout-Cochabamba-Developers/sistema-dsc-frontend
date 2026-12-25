import { programmingState } from '@shared/components/module-card/module-programming';
import { sessionWhen } from '@shared/utils/session-when';

import type { HomeSession } from './home.models';

/** Grupo de la portada en el que se muestra una programación. */
export type HomeSessionGroup = 'enrolled' | 'other';

/**
 * Fecha y horario de cada sesión de una programación, en orden.
 *
 * @param session - Programación.
 */
export function sessionDates(session: HomeSession): readonly string[] {
  return sessionWhen(session);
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
    pinned.has(session.id) || programmingState(session) === 'open';

  const others = sessions.filter((session) => !isMine(session));
  const kept = new Set(
    [...others.filter(comesFirst), ...others.filter((session) => !comesFirst(session))].slice(
      0,
      max,
    ),
  );
  return [...sessions.filter(isMine), ...others.filter((session) => kept.has(session))];
}
