import { HttpErrorResponse } from '@angular/common/http';

import { problemDetailMessage } from '@core/utils/http-error.utils';

/**
 * Error de dominio del historial de rama, traducido desde un Problem Details de la API.
 * Conserva la respuesta HTTP original en `cause`.
 */
export abstract class BranchHistoryError extends Error {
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

/** Ya existe un registro principal vigente (`urn:dsc:branch-history:current-primary-exists`, 409). */
export class CurrentPrimaryBranchExistsError extends BranchHistoryError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('Ya tienes un registro principal vigente. Ciérralo antes de registrar otro.', cause);
  }
}

/** El registro ya estaba cerrado (`urn:dsc:branch-history:already-closed`, 409). */
export class BranchRecordAlreadyClosedError extends BranchHistoryError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('Este registro ya está cerrado.', cause);
  }
}

/**
 * Fechas fuera de regla (`urn:dsc:branch-history:invalid-dates`, 400): fin anterior al inicio,
 * o inicio o fin futuros (hora de Bolivia).
 */
export class InvalidBranchRecordDatesError extends BranchHistoryError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super(
      'Las fechas no son válidas: el fin no puede ser anterior al inicio ni futuro, y el inicio no puede ser futuro.',
      cause,
    );
  }
}

/**
 * Acceso denegado (`urn:dsc:authorization:forbidden`, 403): el registro pertenece a otra persona
 * o la sesión no corresponde a una persona.
 */
export class BranchRecordForbiddenError extends BranchHistoryError {
  /** @param cause - Respuesta HTTP 403. */
  constructor(cause: HttpErrorResponse) {
    super('No tienes autorización para ver o modificar este historial de rama.', cause);
  }
}

const ERRORS_BY_TYPE: ReadonlyMap<string, new (cause: HttpErrorResponse) => BranchHistoryError> =
  new Map([
    ['urn:dsc:branch-history:invalid-dates', InvalidBranchRecordDatesError],
    ['urn:dsc:branch-history:current-primary-exists', CurrentPrimaryBranchExistsError],
    ['urn:dsc:branch-history:already-closed', BranchRecordAlreadyClosedError],
    ['urn:dsc:authorization:forbidden', BranchRecordForbiddenError],
  ]);

/**
 * Traduce un error HTTP con `type` del contrato del historial de rama a su error de dominio.
 *
 * @param error - Error recibido de `HttpClient`.
 * @returns El error de dominio, o el error original si su `type` no pertenece al contrato.
 */
export function toBranchHistoryError(error: unknown): unknown {
  if (!(error instanceof HttpErrorResponse)) {
    return error;
  }
  const type: unknown = error.error?.type;
  const DomainError = typeof type === 'string' ? ERRORS_BY_TYPE.get(type) : undefined;
  return DomainError ? new DomainError(error) : error;
}

/**
 * Mensaje para el usuario de un error del historial de rama.
 *
 * @param error - Error recibido del servicio.
 * @param fallback - Mensaje si la API no aporta uno.
 */
export function branchHistoryErrorMessage(error: unknown, fallback: string): string {
  return error instanceof BranchHistoryError
    ? error.message
    : problemDetailMessage(error, fallback);
}
