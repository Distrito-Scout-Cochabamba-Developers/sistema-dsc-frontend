import type { EnrollmentAction, UnconfirmedEnrollment } from '@core/services/own-enrollment.service';
import { problemDetailMessage } from '@core/utils/http-error.utils';

const UNCONFIRMED: Readonly<
  Record<EnrollmentAction, Readonly<Record<UnconfirmedEnrollment['result'], string>>>
> = {
  enroll: {
    conflict: 'La programación cambió y no se pudo completar la inscripción.',
    failed: 'No se pudo completar la inscripción. Inténtalo de nuevo.',
    unknown:
      'No pudimos confirmar si tu inscripción se guardó. Comprueba su estado antes de repetirla.',
  },
  cancel: {
    conflict: 'La programación cambió y no se pudo cancelar la inscripción.',
    failed: 'No se pudo cancelar la inscripción. Inténtalo de nuevo.',
    unknown:
      'No pudimos confirmar si tu inscripción se canceló. Comprueba su estado antes de repetirlo.',
  },
};

const SAVED: Readonly<Record<EnrollmentAction, string>> = {
  enroll: 'Tu inscripción quedó registrada',
  cancel: 'Tu inscripción quedó cancelada',
};

const NOT_SAVED: Readonly<Record<EnrollmentAction, string>> = {
  enroll: 'Tu inscripción no figura registrada. Puedes intentarlo de nuevo.',
  cancel: 'Tu inscripción sigue registrada. Puedes volver a cancelarla.',
};

/** Aviso con el que una lectura aclara una escritura cuyo resultado se desconocía. */
export interface EnrollmentVerification {
  readonly kind: 'success' | 'error';
  readonly message: string;
}

/**
 * Explica por qué una escritura no quedó confirmada.
 *
 * @remarks
 * Si el resultado se desconoce no usa el detalle del servidor, que podría darla por fallida.
 *
 * @param write - Escritura sin confirmar.
 */
export function unconfirmedMessage({ action, result, error }: UnconfirmedEnrollment): string {
  const message = UNCONFIRMED[action][result];
  return result === 'unknown' ? message : problemDetailMessage(error, message);
}

/**
 * Compara una escritura de resultado desconocido con los datos vigentes.
 *
 * @param write - Escritura que la lectura verificó.
 * @param session - Programación recién leída, si sigue en la lista.
 * @param refusal - Por qué ya no se puede repetir la acción; `null` si se puede.
 * @returns El aviso, o `null` ante un conflicto: su motivo ya se comunicó.
 */
export function verificationOf(
  { action, result }: UnconfirmedEnrollment,
  session: { readonly moduleName: string; readonly isEnrolled: boolean } | undefined,
  refusal: string | null,
): EnrollmentVerification | null {
  if (result !== 'unknown') {
    return null;
  }
  return session?.isEnrolled === (action === 'enroll')
    ? { kind: 'success', message: `${SAVED[action]}: ${session.moduleName}.` }
    : { kind: 'error', message: refusal ?? NOT_SAVED[action] };
}
