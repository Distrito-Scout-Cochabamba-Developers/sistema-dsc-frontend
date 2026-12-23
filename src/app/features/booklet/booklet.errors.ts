import { HttpErrorResponse } from '@angular/common/http';
import { type OperatorFunction, catchError, throwError } from 'rxjs';

import { problemDetailMessage } from '@core/utils/http-error.utils';

/**
 * Error de dominio del cuadernillo, traducido desde un Problem Details de la API.
 * Conserva la respuesta HTTP original en `cause`.
 */
export abstract class BookletError extends Error {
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

/** Acceso denegado (`urn:dsc:authorization:forbidden`, 403). */
export class BookletForbiddenError extends BookletError {
  /** @param cause - Respuesta HTTP 403. */
  constructor(cause: HttpErrorResponse) {
    super('No tienes autorización para esta acción sobre el cuadernillo.', cause);
  }
}

/** La cuenta no tiene un dirigente asociado (`urn:dsc:training-history:leader-not-found`, 404). */
export class BookletLeaderNotFoundError extends BookletError {
  /** @param cause - Respuesta HTTP 404. */
  constructor(cause: HttpErrorResponse) {
    super('Tu cuenta no tiene un dirigente asociado.', cause);
  }
}

/** El dirigente se eligió a sí mismo (`urn:dsc:advisory:self-not-allowed`, 400). */
export class SelfAdvisoryError extends BookletError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('No puedes elegirte a ti mismo como Asesor Personal de Formación.', cause);
  }
}

/** El dirigente ya no puede iniciar un cuadernillo: la pantalla quedó desactualizada. */
export abstract class BookletStartBlockedError extends BookletError {}

/** El dirigente ya tiene IM III (`urn:dsc:booklet:level-completed`, 409). */
export class BookletLevelCompletedError extends BookletStartBlockedError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('Ya completaste el nivel IM III.', cause);
  }
}

/** Falta el tercer envío del cuadernillo IM I-II (`urn:dsc:booklet:third-submission-required`, 409). */
export class ThirdSubmissionRequiredError extends BookletStartBlockedError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('Primero debe hacerse el tercer envío de tu cuadernillo IM I-II.', cause);
  }
}

/** Ya hay un cuadernillo activo (`urn:dsc:booklet:already-active`, 409). */
export class BookletAlreadyActiveError extends BookletStartBlockedError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('Ya tienes un cuadernillo activo.', cause);
  }
}

/** El cuadernillo no existe (`urn:dsc:booklet:not-found`, 404). */
export class BookletNotFoundError extends BookletError {
  /** @param cause - Respuesta HTTP 404. */
  constructor(cause: HttpErrorResponse) {
    super('No encontramos este cuadernillo.', cause);
  }
}

/** El vínculo no existe (`urn:dsc:advisory:not-found`, 404). */
export class AdvisoryNotFoundError extends BookletError {
  /** @param cause - Respuesta HTTP 404. */
  constructor(cause: HttpErrorResponse) {
    super('No encontramos este vínculo de asesoría.', cause);
  }
}

/** La persona elegida no puede ser asesora (`urn:dsc:advisory:advisor-not-eligible`, 400). */
export class AdvisorNotEligibleError extends BookletError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super('La persona elegida ya no puede ser Asesor Personal de Formación. Elige otra.', cause);
  }
}

/** El envío ya no es el siguiente (`urn:dsc:submission:out-of-sequence`, 409). */
export class SubmissionOutOfSequenceError extends BookletError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('Este envío ya no es el que corresponde. Actualizamos la pantalla con el estado vigente.', cause);
  }
}

/** La rama rechazada sigue vigente (`urn:dsc:submission:branch-update-pending`, 409). */
export class BranchUpdatePendingError extends BookletError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super('No se puede enviar hasta que el dirigente actualice su rama actual.', cause);
  }
}

/** La rama actual ya no es la que vio el asesor (`urn:dsc:submission:branch-mismatch`, 409). */
export class BranchMismatchError extends BookletError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super(
      'La rama actual del dirigente cambió mientras tenías abierta la pantalla. Ya mostramos la vigente: revísala antes de continuar.',
      cause,
    );
  }
}

/** Un módulo elegido ya no se puede presentar (`urn:dsc:submission:module-not-presentable`, 400). */
export class ModuleNotPresentableError extends BookletError {
  /** @param cause - Respuesta HTTP 400. */
  constructor(cause: HttpErrorResponse) {
    super(
      'Uno de los módulos elegidos ya no se puede presentar. Revisa la lista vigente y vuelve a enviar.',
      cause,
    );
  }
}

/** El candidato dejó de ser elegible desde la consulta. */
export class ReviewerNotEligibleError extends BookletError {
  constructor(cause: HttpErrorResponse) {
    super('La persona seleccionada ya no puede revisar este cuadernillo. Elige otra.', cause);
  }
}

/** Al menos un cuadernillo del lote ya fue confirmado o cambió de estado (`urn:dsc:level-confirmation:not-pending`, 409). */
export class LevelConfirmationNotPendingError extends BookletError {
  /** @param cause - Respuesta HTTP 409. */
  constructor(cause: HttpErrorResponse) {
    super(
      'Al menos un cuadernillo ya fue confirmado o cambió de estado. Actualizamos la lista con los pendientes vigentes.',
      cause,
    );
  }
}

/** Los archivos superan el límite del servidor (413). */
export class SubmissionTooLargeError extends BookletError {
  /** @param cause - Respuesta HTTP 413. */
  constructor(cause: HttpErrorResponse) {
    super('Los archivos superan el tamaño máximo permitido. Reduce su tamaño e inténtalo de nuevo.', cause);
  }
}

const ERRORS_BY_TYPE: ReadonlyMap<string, new (cause: HttpErrorResponse) => BookletError> = new Map(
  [
    ['urn:dsc:authorization:forbidden', BookletForbiddenError],
    ['urn:dsc:review-assignment:reviewer-not-eligible', ReviewerNotEligibleError],
    ['urn:dsc:training-history:leader-not-found', BookletLeaderNotFoundError],
    ['urn:dsc:advisory:self-not-allowed', SelfAdvisoryError],
    ['urn:dsc:booklet:level-completed', BookletLevelCompletedError],
    ['urn:dsc:booklet:third-submission-required', ThirdSubmissionRequiredError],
    ['urn:dsc:booklet:already-active', BookletAlreadyActiveError],
    ['urn:dsc:booklet:not-found', BookletNotFoundError],
    ['urn:dsc:advisory:not-found', AdvisoryNotFoundError],
    ['urn:dsc:advisory:advisor-not-eligible', AdvisorNotEligibleError],
    ['urn:dsc:submission:out-of-sequence', SubmissionOutOfSequenceError],
    ['urn:dsc:submission:branch-update-pending', BranchUpdatePendingError],
    ['urn:dsc:submission:branch-mismatch', BranchMismatchError],
    ['urn:dsc:submission:module-not-presentable', ModuleNotPresentableError],
    ['urn:dsc:level-confirmation:not-pending', LevelConfirmationNotPendingError],
  ],
);

/**
 * Traduce un error HTTP con `type` del contrato del cuadernillo a su error de dominio.
 *
 * @param error - Error recibido de `HttpClient`.
 * @returns El error de dominio, o el error original si su `type` no pertenece al contrato.
 */
export function toBookletError(error: unknown): unknown {
  if (!(error instanceof HttpErrorResponse)) {
    return error;
  }
  const type: unknown = error.error?.type;
  // El proxy responde 413 con HTML; el detalle de la API, si llega, indica el límite.
  if (error.status === 413 && typeof error.error?.detail !== 'string') {
    return new SubmissionTooLargeError(error);
  }
  const DomainError = typeof type === 'string' ? ERRORS_BY_TYPE.get(type) : undefined;
  return DomainError ? new DomainError(error) : error;
}

/** Relanza los errores HTTP del contrato como errores de dominio del cuadernillo. */
export function bookletDomainErrors<T>(): OperatorFunction<T, T> {
  return catchError((error: unknown) => throwError(() => toBookletError(error)));
}

/**
 * Indica si el error corresponde a un conflicto de estado (`409`) o de inicio bloqueado.
 *
 * @param error - Error del servicio o de un `rxResource`.
 */
export function isBookletConflictError(error: unknown): boolean {
  const http = unwrapHttpError(error);
  return error instanceof BookletStartBlockedError || http?.status === 409;
}

/**
 * Indica si el error corresponde a falta de autorización (`403`).
 *
 * @param error - Error del servicio o de un `rxResource`.
 */
export function isBookletForbiddenError(error: unknown): boolean {
  const http = unwrapHttpError(error);
  return error instanceof BookletForbiddenError || http?.status === 403;
}

/**
 * Indica si la API rechazó los datos de la petición (`400`).
 *
 * @param error - Error del servicio o de un `rxResource`.
 */
export function isBookletInvalidRequestError(error: unknown): boolean {
  return unwrapHttpError(error)?.status === 400;
}

/**
 * Indica si la sesión no tiene un dirigente asociado; solo aplica a las consultas propias (`/me`).
 *
 * @param error - Error del servicio o de un `rxResource`.
 */
export function isMissingLeaderError(error: unknown): boolean {
  return error instanceof BookletLeaderNotFoundError || isBookletForbiddenError(error);
}

/**
 * Indica si el recurso no existe (`404`).
 *
 * @param error - Error del servicio o de un `rxResource`.
 */
export function isBookletNotFoundError(error: unknown): boolean {
  return unwrapHttpError(error)?.status === 404;
}

/**
 * Indica si el estado del cuadernillo ya no es el que muestra la pantalla (`403`, `404` o `409`).
 *
 * @param error - Error de una acción sobre el cuadernillo.
 */
export function isOutdatedBookletError(error: unknown): boolean {
  return (
    isBookletConflictError(error) || isBookletForbiddenError(error) || isBookletNotFoundError(error)
  );
}

function unwrapHttpError(error: unknown): HttpErrorResponse | null {
  if (error instanceof HttpErrorResponse) {
    return error;
  }
  if (error instanceof Error && error.cause instanceof HttpErrorResponse) {
    return error.cause;
  }
  return null;
}

/**
 * Mensaje para el usuario de un error del cuadernillo.
 *
 * @param error - Error del servicio o de un `rxResource`, que envuelve en `cause` los errores HTTP.
 * @param fallback - Mensaje si la API no aporta uno.
 */
export function bookletErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof BookletError) {
    return error.message;
  }
  const source = unwrapHttpError(error) ?? error;
  return problemDetailMessage(source, fallback);
}
