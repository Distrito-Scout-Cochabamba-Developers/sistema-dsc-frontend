import { HttpErrorResponse } from '@angular/common/http';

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

const ERRORS_BY_TYPE: ReadonlyMap<string, new (cause: HttpErrorResponse) => BookletError> = new Map(
  [
    ['urn:dsc:authorization:forbidden', BookletForbiddenError],
    ['urn:dsc:training-history:leader-not-found', BookletLeaderNotFoundError],
    ['urn:dsc:advisory:self-not-allowed', SelfAdvisoryError],
    ['urn:dsc:booklet:level-completed', BookletLevelCompletedError],
    ['urn:dsc:booklet:third-submission-required', ThirdSubmissionRequiredError],
    ['urn:dsc:booklet:already-active', BookletAlreadyActiveError],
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
  const DomainError = typeof type === 'string' ? ERRORS_BY_TYPE.get(type) : undefined;
  return DomainError ? new DomainError(error) : error;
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
 * Indica si la sesión no tiene un dirigente asociado; solo aplica a las consultas propias (`/me`).
 *
 * @param error - Error del servicio o de un `rxResource`.
 */
export function isMissingLeaderError(error: unknown): boolean {
  return error instanceof BookletLeaderNotFoundError || isBookletForbiddenError(error);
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
