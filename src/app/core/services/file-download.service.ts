import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { type Observable, map } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';
import { contentDispositionFileName } from '@core/utils/content-disposition';

/** Archivo recibido de la API. */
export interface DownloadedFile {
  readonly content: Blob;
  /** Nombre original que indica `Content-Disposition`; `null` si falta o no se puede leer. */
  readonly name: string | null;
}

/** Descarga archivos con la sesión: `GET /api/v1/files/{id}` exige el JWT y no admite un enlace directo. */
@Injectable({ providedIn: 'root' })
export class FileDownloadService {
  private readonly http = inject(HttpClient);

  /**
   * Descarga un archivo.
   *
   * @param fileId - Identificador del archivo.
   * @returns Observable con el contenido y el nombre original.
   * @throws {HttpErrorResponse} Si no existe o la sesión no puede leerlo.
   */
  download(fileId: number): Observable<DownloadedFile> {
    return this.http
      .get(apiUrl(`/api/v1/files/${fileId}`), { observe: 'response', responseType: 'blob' })
      .pipe(
        map(({ body, headers }) => ({
          content: body!,
          name: contentDispositionFileName(headers.get('Content-Disposition')),
        })),
      );
  }
}
