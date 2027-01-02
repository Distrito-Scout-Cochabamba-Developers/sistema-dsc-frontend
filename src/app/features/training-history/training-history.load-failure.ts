import type { StateCardVariant } from '@shared/components/state-card';

import {
  TrainingHistoryForbiddenError,
  TrainingLeaderNotFoundError,
  trainingHistoryErrorMessage,
} from './training-history.errors';

/** Error de carga listo para pintar. */
export interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly retryable: boolean;
}

/**
 * Describe un error al cargar los módulos y niveles de un dirigente.
 *
 * @param error - Error recibido del servicio.
 * @param ownHistory - `true` si el dirigente consulta los suyos.
 * @returns Título, mensaje y si tiene sentido reintentar.
 */
export function toLoadFailure(error: unknown, ownHistory: boolean): LoadFailure {
  if (error instanceof TrainingLeaderNotFoundError) {
    return ownHistory
      ? {
          title: 'Tu cuenta no tiene un dirigente asociado',
          message:
            'Pide a la Secretaría Distrital que vincule tu cuenta con tu registro de dirigente.',
          variant: 'info',
          retryable: false,
        }
      : {
          title: 'Dirigente no encontrado',
          message: error.message,
          variant: 'info',
          retryable: false,
        };
  }
  if (error instanceof TrainingHistoryForbiddenError) {
    return {
      title: 'No puedes ver estos módulos y niveles',
      message:
        'Solo el propio dirigente y los roles autorizados pueden consultar estos módulos y niveles.',
      variant: 'danger',
      retryable: false,
    };
  }
  return {
    title: 'No se pudieron cargar los módulos y niveles',
    message: trainingHistoryErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
    variant: 'danger',
    retryable: true,
  };
}
