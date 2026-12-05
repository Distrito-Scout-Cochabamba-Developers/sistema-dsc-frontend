import { joinPersonName } from '@core/utils/person-name.utils';
import type { AttendanceChecklistAttendee } from '@shared/components/form-controls/attendance-checklist/attendance-checklist.component';

import type { AttendanceEntryDto, AttendeeDto } from './attendance-list.models';

/** Ruta de las sesiones con lista de asistencia. */
export const ATTENDANCE_SESSIONS_PATH = '/formacion/asistencia';

/**
 * Formatea una fecha `yyyy-MM-dd` como `dd/MM/yyyy` sin pasar por `Date`, para no desplazarla
 * por zona horaria.
 *
 * @param isoDate - Fecha `yyyy-MM-dd`.
 */
export function formatSessionDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

/**
 * Formatea un instante ISO-8601 UTC en fecha y hora de Bolivia.
 *
 * @param instant - Instante ISO-8601.
 */
export function formatBoliviaInstant(instant: string): string {
  return new Date(instant).toLocaleString('es-BO', {
    timeZone: 'America/La_Paz',
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

/**
 * Adapta los inscritos de la API a las filas de `app-attendance-checklist`; una lista sin anotar
 * (`present: null`) empieza con todos ausentes.
 *
 * @param attendees - Inscritos de la lista.
 */
export function toChecklistAttendees(
  attendees: readonly AttendeeDto[],
): AttendanceChecklistAttendee[] {
  return attendees.map((attendee) => ({
    id: attendee.enrollmentId,
    fullName: joinPersonName(attendee.firstName, attendee.lastName),
    ci: attendee.ciExtension ? `${attendee.ciNumber} ${attendee.ciExtension}` : attendee.ciNumber,
    type: attendee.attendeeType,
    present: attendee.present ?? false,
  }));
}

/**
 * Convierte las filas de la checklist en entradas para anotar o corregir la lista.
 *
 * @param attendees - Estado de la checklist.
 */
export function toAttendanceEntries(
  attendees: readonly AttendanceChecklistAttendee[],
): AttendanceEntryDto[] {
  return attendees.map((attendee) => ({ enrollmentId: attendee.id, present: attendee.present }));
}
