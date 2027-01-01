import { HttpErrorResponse } from '@angular/common/http';

import { problemDetailMessage } from '@core/utils/http-error.utils';

/**
 * Error de dominio de la lista de asistencia, traducido desde un Problem Details de la API.
 * Conserva la respuesta HTTP original en `cause`.
 */
export abstract class AttendanceListError extends Error {
  /**
   * @param message - Mensaje para el usuario, sin datos personales.
   * @param cause - Respuesta HTTP que originó el error.
   */
  protected constructor(
    message: string,
    override readonly cause: HttpErrorResponse,
  ) {
    super(message, { cause });
    this.name = new.target.name;
  }
}

/** La sesión o su programación están canceladas (`urn:dsc:attendance:session-cancelled`, 409). */
export class SessionCancelledError extends AttendanceListError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('La sesión está cancelada: su lista de asistencia no se puede anotar.', cause);
  }
}

/** La sesión aún no comenzó (`urn:dsc:attendance:session-not-started`, 409). */
export class SessionNotStartedError extends AttendanceListError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('La lista se puede anotar desde la hora de inicio de la sesión.', cause);
  }
}

/**
 * El plazo del Disertante terminó con la última sesión de la programación
 * (`urn:dsc:attendance:recording-closed`, 409).
 */
export class AttendanceRecordingClosedError extends AttendanceListError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super(
      'El plazo para anotar la lista terminó con la última sesión del módulo. Pide a la Secretaría Distrital o al Coordinador de Adultos en el Escultismo que la anote.',
      cause,
    );
  }
}

/**
 * La lista ya fue anotada (`urn:dsc:attendance:already-recorded`, 409); desde entonces solo la
 * Secretaría Distrital la corrige.
 */
export class AttendanceAlreadyRecordedError extends AttendanceListError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('La lista ya fue anotada. Solo la Secretaría Distrital puede corregirla.', cause);
  }
}

/** Se intentó corregir una lista aún no anotada (`urn:dsc:attendance:not-recorded`, 409). */
export class AttendanceNotRecordedError extends AttendanceListError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('La lista aún no fue anotada: no hay nada que corregir.', cause);
  }
}

/**
 * Entradas inválidas (`urn:dsc:attendance:invalid-entries`, 400): faltan o sobran inscripciones,
 * hay duplicados, alguna es de otra programación o el motivo supera 255 caracteres.
 */
export class InvalidAttendanceEntriesError extends AttendanceListError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super(
      'Los inscritos enviados no coinciden con la lista de la sesión. Vuelve a cargarla e inténtalo de nuevo.',
      cause,
    );
  }
}

/** La corrección no cambia ningún valor (`urn:dsc:attendance:no-changes`, 400). */
export class NoAttendanceChangesError extends AttendanceListError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('La corrección no cambia ninguna asistencia.', cause);
  }
}

/**
 * Acceso denegado (`urn:dsc:authorization:forbidden`, 403): el usuario no es Disertante de la
 * sesión ni tiene un rol de registro, o intenta corregir sin ser la Secretaría Distrital.
 */
export class AttendanceForbiddenError extends AttendanceListError {
  /** @param cause - Respuesta HTTP 403. */
  constructor(cause: HttpErrorResponse) {
    super('No tienes autorización para esta acción sobre la lista de asistencia.', cause);
  }
}

const ERRORS_BY_TYPE: ReadonlyMap<string, new (cause: HttpErrorResponse) => AttendanceListError> =
  new Map([
    ['urn:dsc:attendance:session-cancelled', SessionCancelledError],
    ['urn:dsc:attendance:session-not-started', SessionNotStartedError],
    ['urn:dsc:attendance:recording-closed', AttendanceRecordingClosedError],
    ['urn:dsc:attendance:already-recorded', AttendanceAlreadyRecordedError],
    ['urn:dsc:attendance:not-recorded', AttendanceNotRecordedError],
    ['urn:dsc:attendance:invalid-entries', InvalidAttendanceEntriesError],
    ['urn:dsc:attendance:no-changes', NoAttendanceChangesError],
    ['urn:dsc:authorization:forbidden', AttendanceForbiddenError],
  ]);

/**
 * Traduce un error HTTP con `type` del contrato de la lista de asistencia a su error de dominio.
 *
 * @param error - Error recibido de `HttpClient`.
 * @returns El error de dominio, o el error original si su `type` no pertenece al contrato.
 */
export function toAttendanceListError(error: unknown): unknown {
  if (!(error instanceof HttpErrorResponse)) {
    return error;
  }
  const type: unknown = error.error?.type;
  const DomainError = typeof type === 'string' ? ERRORS_BY_TYPE.get(type) : undefined;
  return DomainError ? new DomainError(error) : error;
}

/**
 * Mensaje para el usuario de un error de la lista de asistencia.
 *
 * @param error - Error recibido del servicio.
 * @param fallback - Mensaje si la API no aporta uno.
 */
export function attendanceListErrorMessage(error: unknown, fallback: string): string {
  return error instanceof AttendanceListError
    ? error.message
    : problemDetailMessage(error, fallback);
}
