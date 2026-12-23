import { InjectionToken } from '@angular/core';

/**
 * Tamaño máximo por archivo, en MB, que la app acepta antes de subirlo.
 *
 * @remarks
 * Debe coincidir con `FileStorage:MaxFileSizeBytes` del backend; al cambiarlo, ajusta también
 * `client_max_body_size` en `nginx.conf`.
 */
export const MAX_FILE_SIZE_MB = new InjectionToken<number>('MAX_FILE_SIZE_MB', {
  providedIn: 'root',
  factory: () => 50,
});
