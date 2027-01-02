import type { Signal } from '@angular/core';

import { type FileDownload, injectFileDownload } from '@core/services/file-download';

import { trainingHistoryErrorMessage } from './training-history.errors';

/** Certificado de un nivel otorgado. */
export interface LevelCertificate {
  readonly fileId: number;
  readonly levelName: string;
}

const EXTENSION_BY_TYPE: Readonly<Record<string, string>> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

/**
 * Crea la descarga de certificados de una pantalla de niveles. Requiere contexto de inyección.
 *
 * @param personId - Dirigente de la ruta; al cambiar se cancela la descarga en curso.
 * @returns Descarga que guarda cada certificado con su nombre original o, si la API no lo indica,
 * con el del nivel.
 */
export function injectCertificateDownload(
  personId: Signal<number>,
): FileDownload<LevelCertificate> {
  return injectFileDownload<LevelCertificate>(personId, {
    fileName: ({ levelName }, { name, content }) =>
      name ?? `Certificado ${levelName}${EXTENSION_BY_TYPE[content.type] ?? ''}`,
    errorMessage: (error, { levelName }) =>
      trainingHistoryErrorMessage(
        error,
        `No se pudo descargar el certificado de ${levelName}. Inténtalo de nuevo.`,
      ),
  });
}
