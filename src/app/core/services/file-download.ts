import { type Signal, effect, inject, linkedSignal } from '@angular/core';
import { Subscription } from 'rxjs';

import { saveBlob } from '@core/utils/save-blob';

import { type DownloadedFile, FileDownloadService } from './file-download.service';
import { NotificationToastService } from './notification-toast.service';

/** Descarga de archivos de una pantalla, de uno en uno. */
export interface FileDownload<T> {
  /** Identificador del archivo que se está descargando. */
  readonly fileId: Signal<number | null>;
  /** Descarga y guarda un archivo; no hace nada si ya hay otra descarga en curso. */
  start(file: T): void;
}

/** Textos que dependen de la pantalla que descarga. */
export interface FileDownloadOptions<T> {
  /** Nombre, con extensión, con el que se guarda. */
  readonly fileName: (file: T, downloaded: DownloadedFile) => string;
  /** Mensaje del aviso si la descarga falla. */
  readonly errorMessage: (error: unknown, file: T) => string;
}

/**
 * Crea la descarga de archivos de una pantalla. Requiere contexto de inyección.
 *
 * @param routeId - Identificador de la ruta; al cambiar, o al salir de la pantalla, se cancela la
 * descarga en curso para no guardar un archivo de la anterior.
 * @param options - Nombre del archivo guardado y mensaje de error.
 * @returns Archivo en curso y función para iniciar una descarga.
 */
export function injectFileDownload<T extends { readonly fileId: number }>(
  routeId: Signal<number | null>,
  options: FileDownloadOptions<T>,
): FileDownload<T> {
  const files = inject(FileDownloadService);
  const toasts = inject(NotificationToastService);
  const fileId = linkedSignal<number | null, number | null>({
    source: routeId,
    computation: () => null,
  });
  let current = Subscription.EMPTY;

  effect((onCleanup) => {
    routeId();
    onCleanup(() => current.unsubscribe());
  });

  return {
    fileId: fileId.asReadonly(),
    start(file) {
      if (fileId() !== null) {
        return;
      }
      fileId.set(file.fileId);
      current = files.download(file.fileId).subscribe({
        next: (downloaded) => {
          fileId.set(null);
          saveBlob(downloaded.content, options.fileName(file, downloaded));
        },
        error: (error: unknown) => {
          fileId.set(null);
          toasts.error(options.errorMessage(error, file));
        },
      });
    },
  };
}
