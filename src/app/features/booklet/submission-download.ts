import { type Signal, effect, inject, linkedSignal } from '@angular/core';
import { Subscription } from 'rxjs';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { saveBlob } from '@shared/utils/save-blob';

import { bookletErrorMessage } from './booklet.errors';
import type { SubmissionFileDto } from './booklet.models';
import { SubmissionService } from './services/submission.service';

/** Descarga de archivos de una pantalla, de uno en uno. */
export interface SubmissionDownload {
  /** Archivo que se está descargando (`SubmissionFileDto.fileId`). */
  readonly fileId: Signal<number | null>;
  /** Descarga y guarda un archivo; no hace nada si ya hay otra descarga en curso. */
  start(file: SubmissionFileDto): void;
}

/**
 * Crea la descarga de archivos de una pantalla. Requiere contexto de inyección.
 *
 * @param routeId - Identificador de la ruta; al cambiar, o al salir de la pantalla, se cancela la
 * descarga en curso para no guardar un archivo de la anterior.
 */
export function injectSubmissionDownload(routeId: Signal<number | null>): SubmissionDownload {
  const submissions = inject(SubmissionService);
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
      current = submissions.downloadFile(file.fileId).subscribe({
        next: (content) => {
          fileId.set(null);
          saveBlob(content, file.name);
        },
        error: (error: unknown) => {
          fileId.set(null);
          toasts.error(
            bookletErrorMessage(error, `No se pudo descargar «${file.name}». Inténtalo de nuevo.`),
          );
        },
      });
    },
  };
}
