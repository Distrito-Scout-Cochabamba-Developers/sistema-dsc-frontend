import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import type { UploadedFileDto } from '../training-history.models';

/** Tipos de archivo que acepta `POST /api/v1/files` para cualquier {@link CertificatePurpose}. */
export const CERTIFICATE_ACCEPT = 'application/pdf,image/jpeg,image/png';

/** Propósito con el que la API guarda el certificado de un registro manual. */
export type CertificatePurpose = 'PRIOR_MODULE_CERTIFICATE' | 'TRAINING_LEVEL_CERTIFICATE';

/**
 * Sube el certificado de un registro manual y recuerda el último, para que reintentar el registro
 * con el mismo archivo no lo suba otra vez.
 *
 * @remarks
 * Guarda estado de un formulario: se provee en el componente, no en la raíz.
 */
@Injectable()
export class CertificateUpload {
  private readonly http = inject(HttpClient);
  private last: { readonly file: File; readonly id: number } | null = null;

  /**
   * Sube el archivo si no es el último subido.
   *
   * @param file - PDF, JPEG o PNG de hasta `MAX_FILE_SIZE_MB`.
   * @param purpose - Registro al que respalda.
   * @returns Identificador que va en `certificateFileId`.
   * @throws {HttpErrorResponse} Si la API rechaza el archivo.
   */
  async upload(file: File, purpose: CertificatePurpose): Promise<number> {
    if (this.last?.file === file) {
      return this.last.id;
    }
    const form = new FormData();
    form.append('file', file);
    form.append('purpose', purpose);
    const { id } = await firstValueFrom(
      this.http.post<UploadedFileDto>(apiUrl('/api/v1/files'), form),
    );
    this.last = { file, id };
    return id;
  }

  /** Olvida el último certificado: el siguiente intento lo sube de nuevo. */
  discard(): void {
    this.last = null;
  }
}
