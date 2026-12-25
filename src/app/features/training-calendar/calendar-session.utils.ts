/** Días con sesión e inscripción a partir del DTO del calendario. */
import { programmingState } from '@shared/components/module-card/module-programming';
import type { SessionSchedule } from '@shared/utils/session-when';

import { isoDateTimeToLocalDate } from './calendar-month.utils';
import type { CalendarSessionApiDto } from './training-calendar.models';

/**
 * Indica si el dirigente puede abrir el modal de inscripción.
 *
 * @param session - Programación.
 * @param now - Reloj de referencia.
 */
export function canEnroll(session: CalendarSessionApiDto, now: Date = new Date()): boolean {
  return programmingState(session, now) === 'open';
}

/**
 * Días de Bolivia en los que la programación tiene sesión, sin repetir.
 *
 * @remarks
 * Sin el detalle de sesiones solo se conoce el día de inicio.
 *
 * @param session - Programación.
 */
export function sessionDays(session: CalendarSessionApiDto): readonly string[] {
  return [
    ...new Set(schedulesOf(session).map(({ startsAt }) => isoDateTimeToLocalDate(startsAt))),
  ];
}

/**
 * Programaciones con sesión en un día, ordenadas por la hora de su primera sesión de ese día.
 *
 * @param sessions - Programaciones.
 * @param isoDate - Día de Bolivia, `YYYY-MM-DD`.
 */
export function sessionsOnDay(
  sessions: readonly CalendarSessionApiDto[],
  isoDate: string,
): readonly CalendarSessionApiDto[] {
  return sessions
    .flatMap((session) => {
      const first = schedulesOf(session).find(
        ({ startsAt }) => isoDateTimeToLocalDate(startsAt) === isoDate,
      );
      return first ? [{ session, start: Date.parse(first.startsAt) }] : [];
    })
    .sort((left, right) => left.start - right.start)
    .map(({ session }) => session);
}

function schedulesOf(session: CalendarSessionApiDto): readonly SessionSchedule[] {
  return session.schedules?.length ? session.schedules : [session];
}
