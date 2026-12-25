/**
 * Derivación de insignias y copy de cupos a partir del DTO de sesión.
 */
import { deduplicateInstructors } from '@shared/utils/instructor.utils';
import type { SessionSchedule } from '@shared/utils/session-when';

import { isoDateTimeToLocalDate } from './calendar-month.utils';
import type {
  CalendarCodeNameApiDto,
  CalendarSessionApiDto,
  CalendarSessionBadge,
  CalendarSessionInstructorApiDto,
} from './training-calendar.models';

const SPANISH_LIST = new Intl.ListFormat('es', { type: 'conjunction' });

/**
 * Insignia de estado para la tarjeta. `Inscrito` gana si la sesión sigue vigente.
 *
 * @param session - Programación.
 * @param now - Reloj de referencia.
 */
export function sessionBadge(
  session: CalendarSessionApiDto,
  now: Date = new Date(),
): CalendarSessionBadge {
  if (session.status === 'CANCELLED') {
    return 'cancelled';
  }

  if (session.status === 'FINISHED' || new Date(session.endsAt).getTime() <= now.getTime()) {
    return 'finished';
  }

  if (session.isEnrolled) {
    return 'enrolled';
  }

  if (session.status === 'FULL' || session.remainingSeats === 0) {
    return 'full';
  }

  if (!session.isEnrollmentOpen) {
    return 'closed';
  }

  return 'available';
}

/**
 * Indica si el dirigente puede abrir el modal de inscripción.
 *
 * @param session - Programación.
 * @param now - Reloj de referencia.
 */
export function canEnroll(session: CalendarSessionApiDto, now: Date = new Date()): boolean {
  return sessionBadge(session, now) === 'available';
}

/**
 * Indica si la persona inscrita puede cancelar su inscripción.
 *
 * @param session - Programación.
 */
export function canCancelEnrollment(session: CalendarSessionApiDto): boolean {
  return session.isEnrolled && session.canCancelEnrollment === true;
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

/**
 * Niveles de formación en los que el módulo es obligatorio (`A, B y C`); vacío si no se conoce ninguno.
 *
 * @param session - Programación.
 */
export function mandatoryLevelNames(session: CalendarSessionApiDto): string {
  return SPANISH_LIST.format((session.mandatoryLevels ?? []).map(({ name }) => name));
}

function schedulesOf(session: CalendarSessionApiDto): readonly SessionSchedule[] {
  return session.schedules?.length ? session.schedules : [session];
}

/**
 * Etiqueta corta de la insignia.
 *
 * @param badge - Estado visual.
 */
export function sessionBadgeLabel(badge: CalendarSessionBadge): string {
  switch (badge) {
    case 'available':
      return 'Próximo';
    case 'enrolled':
      return 'Inscrito';
    case 'full':
      return 'Cupo lleno';
    case 'closed':
      return 'Inscripción cerrada';
    case 'finished':
      return 'Finalizado';
    case 'cancelled':
      return 'Cancelado';
  }
}

/**
 * Texto de cupos (`5 / 20` o `Sin cupo límite`).
 *
 * @param session - Programación.
 */
export function sessionSeatsLabel(session: CalendarSessionApiDto): string {
  if (session.capacity === null || session.remainingSeats === null) {
    return 'Sin cupo límite';
  }

  return `${session.remainingSeats} de ${session.capacity} cupos`;
}

/**
 * Líneas de formación del módulo; sin el detalle, la única que envía la API, o ninguna.
 *
 * @param session - Programación.
 */
export function sessionLines(session: CalendarSessionApiDto): readonly CalendarCodeNameApiDto[] {
  if (session.lines?.length) {
    return session.lines;
  }
  return session.moduleTypeCode
    ? [{ code: session.moduleTypeCode, name: session.moduleTypeName }]
    : [];
}

/**
 * Lista deduplicada de disertantes asignados a una programación del calendario,
 * usando `instructors` con respaldo en `instructor`.
 *
 * @param session - Programación del calendario.
 */
export function assignedCalendarInstructors(
  session: CalendarSessionApiDto,
): readonly CalendarSessionInstructorApiDto[] {
  const raw = session.instructors?.length
    ? session.instructors
    : session.instructor
      ? [session.instructor]
      : [];
  return deduplicateInstructors(raw);
}
