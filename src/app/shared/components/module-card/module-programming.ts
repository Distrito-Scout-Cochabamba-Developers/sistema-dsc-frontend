import { boliviaDate } from '@shared/utils/bolivia-today';
import { deduplicateInstructors } from '@shared/utils/instructor.utils';
import { type ProgrammingSchedule, sessionWhen } from '@shared/utils/session-when';

const SPANISH_LIST = new Intl.ListFormat('es', { type: 'conjunction' });

/** Línea o nivel de formación. */
export interface CodeName {
  readonly code: string;
  readonly name: string;
}

/** Disertante de una sesión de la programación. */
export interface ProgrammingInstructor {
  readonly type: 'INTERNAL' | 'EXTERNAL';
  readonly fullName: string;
  readonly phone: string | null;
  readonly institution: string | null;
  readonly personId: number | null;
  readonly userId: number | null;
  readonly partNumber?: number | null;
}

/**
 * Programación de un módulo de formación, como la devuelve `GET /api/v1/calendar/sessions`.
 *
 * @remarks
 * Los campos opcionales faltan en un backend anterior.
 */
export interface ModuleProgramming extends ProgrammingSchedule {
  readonly id: number;
  /** Id del módulo de formación en texto. */
  readonly moduleCode: string;
  readonly moduleName: string;
  /** Primera línea del módulo; respaldo de `lines`. */
  readonly moduleTypeCode?: string;
  readonly moduleTypeName?: string;
  readonly lines?: readonly CodeName[];
  /** Niveles que piden el módulo como obligatorio. */
  readonly mandatoryLevels?: readonly CodeName[];
  readonly location: string | null;
  readonly status: string;
  /** Personas inscritas. */
  readonly enrolledCount: number;
  /** Cupos libres; `null` si no hay límite. */
  readonly remainingSeats: number | null;
  readonly isEnrolled: boolean;
  /** Mismo criterio con el que el servidor valida la inscripción. */
  readonly isEnrollmentOpen: boolean;
  /** Si la persona inscrita todavía puede cancelar; ausente equivale a `false`. */
  readonly canCancelEnrollment?: boolean;
  /** La persona dicta alguna sesión: no puede inscribirse. */
  readonly isInstructor?: boolean;
  readonly instructor?: ProgrammingInstructor | null;
  readonly instructors?: readonly ProgrammingInstructor[];
}

/** Situación de una programación para la persona que la ve. */
export type ProgrammingState =
  | 'open'
  | 'enrolled'
  | 'instructor'
  | 'full'
  | 'closed'
  | 'finished'
  | 'cancelled';

/**
 * Situación de una programación; estar inscrito prevalece mientras siga vigente.
 *
 * @param programming - Programación.
 * @param now - Reloj de referencia.
 */
export function programmingState(
  programming: ModuleProgramming,
  now: Date = new Date(),
): ProgrammingState {
  if (programming.status === 'CANCELLED') {
    return 'cancelled';
  }
  if (programming.status === 'FINISHED' || Date.parse(programming.endsAt) <= now.getTime()) {
    return 'finished';
  }
  if (programming.isEnrolled) {
    return 'enrolled';
  }
  if (programming.isInstructor) {
    return 'instructor';
  }
  if (programming.status === 'FULL' || programming.remainingSeats === 0) {
    return 'full';
  }
  return programming.isEnrollmentOpen ? 'open' : 'closed';
}

/**
 * Indica si la persona inscrita puede cancelar su inscripción.
 *
 * @param programming - Programación.
 */
export function canCancelEnrollment(programming: ModuleProgramming): boolean {
  return programming.isEnrolled && programming.canCancelEnrollment === true;
}

const NO_LONGER_ALLOWED = {
  enroll: 'La programación cambió y ya no admite tu inscripción.',
  cancel: 'La programación cambió y ya no puedes cancelar tu inscripción.',
} as const;

/**
 * Explica por qué los datos vigentes ya no admiten una acción que la persona tenía abierta.
 *
 * @param action - Inscribirse o cancelar la inscripción.
 * @param programming - Programación recién leída; ausente si ya no está en la lista.
 * @returns El motivo, o `null` si la acción sigue disponible.
 */
export function enrollmentRefusal(
  action: keyof typeof NO_LONGER_ALLOWED,
  programming: ModuleProgramming | null | undefined,
): string | null {
  const allowed =
    !!programming &&
    (action === 'enroll'
      ? programmingState(programming) === 'open'
      : canCancelEnrollment(programming));
  return allowed ? null : NO_LONGER_ALLOWED[action];
}

/**
 * Líneas de formación del módulo; sin el detalle, la única que envía la API, o ninguna.
 *
 * @param programming - Programación.
 */
export function programmingLines(programming: ModuleProgramming): readonly CodeName[] {
  if (programming.lines?.length) {
    return programming.lines;
  }
  return programming.moduleTypeCode
    ? [{ code: programming.moduleTypeCode, name: programming.moduleTypeName ?? '' }]
    : [];
}

/**
 * Une nombres en una frase: `A, B y C`.
 *
 * @param items - Líneas o niveles.
 */
export function joinNames(items: readonly CodeName[]): string {
  return SPANISH_LIST.format(items.map(({ name }) => name));
}

/**
 * Cupos que quedan. Vacío si no hay límite: que cualquiera pueda inscribirse no necesita aviso.
 *
 * @param programming - Programación.
 */
export function seatsLabel({ remainingSeats }: ModuleProgramming): string {
  if (remainingSeats === null) {
    return '';
  }
  if (remainingSeats <= 0) {
    return 'No quedan cupos';
  }
  return remainingSeats === 1 ? 'Queda 1 cupo' : `Quedan ${remainingSeats} cupos`;
}

/**
 * Cantidad de personas inscritas.
 *
 * @param programming - Programación.
 */
export function enrolledLabel({ enrolledCount }: ModuleProgramming): string {
  if (enrolledCount === 0) {
    return 'Nadie inscrito todavía';
  }
  return enrolledCount === 1 ? '1 persona inscrita' : `${enrolledCount} personas inscritas`;
}

/**
 * Personas inscritas y, mientras importen para decidir, cupos que quedan.
 *
 * @param programming - Programación.
 * @param state - Situación de la programación.
 */
export function occupancyLabel(programming: ModuleProgramming, state: ProgrammingState): string {
  const seats =
    state === 'open' || state === 'enrolled' || state === 'full' ? seatsLabel(programming) : '';
  return [seats, enrolledLabel(programming)].filter(Boolean).join(' · ');
}

/**
 * Disertantes de la programación, sin repetir.
 *
 * @param programming - Programación.
 */
export function programmingInstructors(
  programming: ModuleProgramming,
): readonly ProgrammingInstructor[] {
  return deduplicateInstructors(
    programming.instructors?.length ? programming.instructors : [programming.instructor],
  );
}

/** Fecha de una sesión y si cae en el día elegido. */
export interface ProgrammingDate {
  readonly text: string;
  readonly onDay: boolean;
}

/**
 * Fecha y horario de cada sesión; señala las del día elegido solo si hay varias.
 *
 * @param programming - Programación.
 * @param day - Día de Bolivia (`YYYY-MM-DD`), o `null`.
 */
export function programmingDates(
  programming: ModuleProgramming,
  day: string | null = null,
): readonly ProgrammingDate[] {
  const schedules = programming.schedules ?? [];
  return sessionWhen(programming).map((text, index) => ({
    text,
    onDay:
      day !== null &&
      schedules.length > 1 &&
      boliviaDate(new Date(schedules[index]!.startsAt)) === day,
  }));
}
