import type { Signal } from '@angular/core';

import { type FileDownload, injectFileDownload } from '@core/services/file-download';

import { bookletErrorMessage } from './booklet.errors';
import type { SubmissionFileDto } from './booklet.models';

/**
 * Crea la descarga de archivos de los envíos de una pantalla. Requiere contexto de inyección.
 *
 * @param routeId - Identificador de la ruta; al cambiar se cancela la descarga en curso.
 * @returns Descarga que guarda cada archivo con el nombre que tiene en el envío.
 */
export function injectSubmissionDownload(
  routeId: Signal<number | null>,
): FileDownload<SubmissionFileDto> {
  return injectFileDownload<SubmissionFileDto>(routeId, {
    fileName: (file) => file.name,
    errorMessage: (error, file) =>
      bookletErrorMessage(error, `No se pudo descargar «${file.name}». Inténtalo de nuevo.`),
  });
}
