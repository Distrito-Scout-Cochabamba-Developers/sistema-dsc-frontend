import { joinPersonName } from '@core/utils/person-name.utils';
import type {
  AttendanceChecklistAttendee,
  AttendanceChecklistTypeLabels,
} from '@shared/components/form-controls/attendance-checklist/attendance-checklist.component';

import type { AttendanceEntryDto, AttendanceListDto, AttendeeDto } from './attendance-list.models';

/** Ruta de las sesiones con lista de asistencia. */
export const ATTENDANCE_SESSIONS_PATH = '/formacion/asistencia';

/** Etiqueta de cada tipo de inscrito: la condición que tenía al inscribirse. */
export const ATTENDEE_TYPE_LABELS: AttendanceChecklistTypeLabels = {
  LEADER: 'Dirigente',
  ROVER: 'Rover',
  ROVER_WITHOUT_ACCOUNT: 'Rover sin cuenta',
  UNKNOWN: 'Condición sin registrar',
};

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

/**
 * Traslada lo marcado en pantalla a una lista recién cargada, emparejando por inscripción.
 * Los inscritos que no estaban en pantalla quedan como llegaron.
 *
 * @param list - Lista devuelta por la API.
 * @param marked - Estado de la checklist antes de recargar.
 */
export function withMarkedAttendance(
  list: AttendanceListDto,
  marked: readonly AttendanceChecklistAttendee[],
): AttendanceListDto {
  const presentById = new Map(marked.map((attendee) => [attendee.id, attendee.present]));
  return {
    ...list,
    attendees: list.attendees.map((attendee) => ({
      ...attendee,
      present: presentById.get(attendee.enrollmentId) ?? attendee.present,
    })),
  };
}
