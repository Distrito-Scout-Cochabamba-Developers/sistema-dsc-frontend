import { HttpErrorResponse } from '@angular/common/http';
import { type OperatorFunction, catchError, throwError } from 'rxjs';

import { problemDetailMessage } from '@core/utils/http-error.utils';

import { WITHDRAWAL_REASON_MAX_LENGTH } from './training-history.models';

/**
 * Error de dominio del historial formativo, traducido desde un Problem Details de la API.
 * Conserva la respuesta HTTP original en `cause`.
 */
export abstract class TrainingHistoryError extends Error {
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

/**
 * El dirigente no existe o la sesión no tiene dirigente asociado
 * (`urn:dsc:training-history:leader-not-found`, 404).
 */
export class TrainingLeaderNotFoundError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 404. */
  constructor(cause: HttpErrorResponse) {
    super('No se encontró el dirigente.', cause);
  }
}

/**
 * Acceso denegado (`urn:dsc:authorization:forbidden`, 403): la sesión no puede ver este historial
 * o no puede registrar módulos previos ni gestionar niveles.
 */
export class TrainingHistoryForbiddenError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 403. */
  constructor(cause: HttpErrorResponse) {
    super('No tienes autorización para esta acción sobre estos módulos y niveles.', cause);
  }
}

/** Falta el certificado del registro manual (`urn:dsc:training-history:certificate-required`, 400). */
export class CertificateRequiredError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('El registro de un módulo previo requiere el certificado.', cause);
  }
}

/**
 * El certificado no existe, tiene otro propósito o lo subió otra persona
 * (`invalid-certificate` de `training-history` o `training-level`, 400).
 */
export class InvalidCertificateError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('El certificado no es válido. Vuelve a subirlo.', cause);
  }
}

/**
 * El certificado ya se usó en otro registro
 * (`certificate-already-used` de `training-history` o `training-level`, 409).
 */
export class CertificateAlreadyUsedError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('Este certificado ya se usó en otro registro.', cause);
  }
}

/** La fecha de aprobación es futura en hora de Bolivia (`urn:dsc:training-history:approval-date-in-future`, 400). */
export class ApprovalDateInFutureError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('La fecha de aprobación no puede ser futura.', cause);
  }
}

/** El módulo no existe o está inactivo (`urn:dsc:training-history:module-not-found`, 400). */
export class PriorModuleNotFoundError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('El módulo seleccionado no existe o está inactivo.', cause);
  }
}

/**
 * Ya hay un registro manual del mismo módulo con la misma fecha
 * (`urn:dsc:training-history:duplicate-prior-module`, 409).
 */
export class DuplicatePriorModuleError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('Este módulo ya está registrado con esa fecha de aprobación.', cause);
  }
}

/** La búsqueda de dirigentes tiene menos de 3 caracteres (`urn:dsc:training-history:search-too-short`, 400). */
export class LeaderSearchTooShortError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('Escribe al menos 3 caracteres para buscar.', cause);
  }
}

/** La fecha de obtención es futura en hora de Bolivia (`urn:dsc:training-level:granted-on-in-future`, 400). */
export class GrantedOnInFutureError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('La fecha de obtención no puede ser futura.', cause);
  }
}

/** El nivel no existe o está inactivo (`urn:dsc:training-level:level-not-found`, 400). */
export class LevelNotFoundError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('El nivel seleccionado no existe o está inactivo.', cause);
  }
}

/** El dirigente ya tiene vigente ese nivel (`urn:dsc:training-level:already-granted`, 409). */
export class LevelAlreadyGrantedError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('El dirigente ya tiene este nivel.', cause);
  }
}

/** Falta el motivo del retiro (`urn:dsc:training-level:withdrawal-reason-required`, 400). */
export class WithdrawalReasonRequiredError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('Indica el motivo del retiro.', cause);
  }
}

/** El motivo del retiro supera el máximo (`urn:dsc:training-level:withdrawal-reason-too-long`, 400). */
export class WithdrawalReasonTooLongError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super(`El motivo admite hasta ${WITHDRAWAL_REASON_MAX_LENGTH} caracteres.`, cause);
  }
}

/** El nivel otorgado no existe o es de otro dirigente (`urn:dsc:training-level:grant-not-found`, 404). */
export class GrantNotFoundError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 404. */
  constructor(cause: HttpErrorResponse) {
    super('No se encontró el nivel otorgado a este dirigente.', cause);
  }
}

/** El nivel ya estaba retirado; se conserva el primer retiro (`urn:dsc:training-level:already-withdrawn`, 409). */
export class LevelAlreadyWithdrawnError extends TrainingHistoryError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('Este nivel ya fue retirado.', cause);
  }
}

const ERRORS_BY_TYPE: ReadonlyMap<string, new (cause: HttpErrorResponse) => TrainingHistoryError> =
  new Map([
    ['urn:dsc:training-history:leader-not-found', TrainingLeaderNotFoundError],
    ['urn:dsc:authorization:forbidden', TrainingHistoryForbiddenError],
    ['urn:dsc:training-history:certificate-required', CertificateRequiredError],
    ['urn:dsc:training-history:invalid-certificate', InvalidCertificateError],
    ['urn:dsc:training-history:certificate-already-used', CertificateAlreadyUsedError],
    ['urn:dsc:training-history:approval-date-in-future', ApprovalDateInFutureError],
    ['urn:dsc:training-history:module-not-found', PriorModuleNotFoundError],
    ['urn:dsc:training-history:duplicate-prior-module', DuplicatePriorModuleError],
    ['urn:dsc:training-history:search-too-short', LeaderSearchTooShortError],
    ['urn:dsc:training-level:granted-on-in-future', GrantedOnInFutureError],
    ['urn:dsc:training-level:level-not-found', LevelNotFoundError],
    ['urn:dsc:training-level:already-granted', LevelAlreadyGrantedError],
    ['urn:dsc:training-level:withdrawal-reason-required', WithdrawalReasonRequiredError],
    ['urn:dsc:training-level:withdrawal-reason-too-long', WithdrawalReasonTooLongError],
    ['urn:dsc:training-level:grant-not-found', GrantNotFoundError],
    ['urn:dsc:training-level:already-withdrawn', LevelAlreadyWithdrawnError],
    ['urn:dsc:training-level:invalid-certificate', InvalidCertificateError],
    ['urn:dsc:training-level:certificate-already-used', CertificateAlreadyUsedError],
  ]);

/**
 * Traduce un error HTTP con `type` del contrato del historial formativo a su error de dominio.
 *
 * @param error - Error recibido de `HttpClient`.
 * @returns El error de dominio, o el error original si su `type` no pertenece al contrato.
 */
export function toTrainingHistoryError(error: unknown): unknown {
  if (!(error instanceof HttpErrorResponse)) {
    return error;
  }
  const type: unknown = error.error?.type;
  const DomainError = typeof type === 'string' ? ERRORS_BY_TYPE.get(type) : undefined;
  return DomainError ? new DomainError(error) : error;
}

/**
 * Operador que relanza los errores HTTP del contrato como errores de dominio.
 *
 * @returns Operador que aplica {@link toTrainingHistoryError} a cada error.
 */
export function domainErrors<T>(): OperatorFunction<T, T> {
  return catchError((error: unknown) => throwError(() => toTrainingHistoryError(error)));
}

/**
 * Mensaje para el usuario de un error del historial formativo.
 *
 * @param error - Error recibido del servicio.
 * @param fallback - Mensaje si la API no aporta uno.
 */
export function trainingHistoryErrorMessage(error: unknown, fallback: string): string {
  return error instanceof TrainingHistoryError
    ? error.message
    : problemDetailMessage(error, fallback);
}

/**
 * Recupera el error original de un `rxResource`, que envuelve en `cause` los errores que no son
 * `Error` (como `HttpErrorResponse`).
 *
 * @param error - Error expuesto por el recurso.
 */
export function unwrapResourceError(error: Error): unknown {
  return !(error instanceof TrainingHistoryError) && error.cause instanceof HttpErrorResponse
    ? error.cause
    : error;
}
