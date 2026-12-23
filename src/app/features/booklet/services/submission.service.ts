import { HttpClient, type HttpEvent, HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, type Observable, concatMap, of } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import { bookletDomainErrors } from '../booklet.errors';
import type {
  ModuleCheckDto,
  NewSubmission,
  SubmissionDto,
  SubmissionUpload,
} from '../booklet.models';

function toFormData(submission: NewSubmission): FormData {
  const form = new FormData();
  form.append('expectedNumber', String(submission.expectedNumber));
  form.append('expectedVersion', String(submission.expectedVersion));
  if (submission.confirmedBranchCode) {
    form.append('confirmedBranchCode', submission.confirmedBranchCode);
  }
  form.append('booklet', submission.booklet);
  form.append('programCycle', submission.programCycle);
  for (const file of submission.attachments) {
    form.append('attachments', file);
  }
  for (const moduleId of submission.presentedModuleIds ?? []) {
    form.append('presentedModuleIds', String(moduleId));
  }
  return form;
}

function toUpload(event: HttpEvent<SubmissionDto>): Observable<SubmissionUpload> {
  switch (event.type) {
    case HttpEventType.UploadProgress:
      return of({
        kind: 'uploading',
        percent: event.total ? Math.round((event.loaded / event.total) * 100) : null,
      });
    case HttpEventType.Response:
      return of({ kind: 'completed', submission: event.body! });
    default:
      return EMPTY;
  }
}

/** Consume la API de envíos de un cuadernillo. */
@Injectable({ providedIn: 'root' })
export class SubmissionService {
  private readonly http = inject(HttpClient);

  /**
   * Lista todas las versiones de los envíos de un cuadernillo.
   *
   * @param bookletId - Identificador del cuadernillo.
   * @returns Observable con los envíos, sus archivos y sus revisiones.
   * @throws {BookletForbiddenError} Si la sesión no puede verlos.
   */
  getSubmissions(bookletId: number): Observable<readonly SubmissionDto[]> {
    return this.http
      .get<readonly SubmissionDto[]>(apiUrl(`/api/v1/booklets/${bookletId}/submissions`))
      .pipe(bookletDomainErrors());
  }

  /**
   * Consulta los módulos que el dirigente puede presentar hoy y si cumplen el requisito del nivel.
   *
   * @param bookletId - Identificador del cuadernillo.
   * @returns Observable con el cotejo de todos los módulos presentables.
   * @throws {BookletForbiddenError} Si la sesión no es la del asesor vigente ni supervisa.
   */
  getPresentableModules(bookletId: number): Observable<ModuleCheckDto> {
    return this.http
      .get<ModuleCheckDto>(apiUrl(`/api/v1/booklets/${bookletId}/presentable-modules`))
      .pipe(bookletDomainErrors());
  }

  /**
   * Hace un envío o un reenvío. Cancelar la suscripción cancela la subida.
   *
   * @param bookletId - Identificador del cuadernillo.
   * @param submission - Archivos, secuencia esperada, rama confirmada y módulos presentados.
   * @returns Observable con el avance de la subida y, al final, el envío registrado.
   * @throws {SubmissionOutOfSequenceError} Si ya no es el siguiente envío.
   * @throws {BranchUpdatePendingError} Si el dirigente no actualizó la rama rechazada.
   * @throws {BranchMismatchError} Si la rama confirmada ya no es la actual.
   * @throws {ModuleNotPresentableError} Si un módulo elegido ya no se puede presentar.
   * @throws {SubmissionTooLargeError} Si el servidor rechaza el tamaño.
   */
  submit(bookletId: number, submission: NewSubmission): Observable<SubmissionUpload> {
    return this.http
      .post<SubmissionDto>(
        apiUrl(`/api/v1/booklets/${bookletId}/submissions`),
        toFormData(submission),
        { observe: 'events', reportUploadProgress: true },
      )
      .pipe(concatMap(toUpload), bookletDomainErrors());
  }

  /**
   * Avisa al dirigente que su rama actual no es correcta; bloquea el envío hasta que la cambie.
   *
   * @param bookletId - Identificador del cuadernillo.
   * @param branchCode - Rama que vio el asesor.
   * @throws {BranchMismatchError} Si la rama actual del dirigente ya es otra.
   */
  reportIncorrectBranch(bookletId: number, branchCode: string): Observable<void> {
    return this.http
      .post<void>(apiUrl(`/api/v1/booklets/${bookletId}/incorrect-branch`), { branchCode })
      .pipe(bookletDomainErrors());
  }

  /**
   * Retira el aviso de rama incorrecta y vuelve a habilitar el envío. Repetirlo no falla.
   *
   * @param bookletId - Identificador del cuadernillo.
   * @throws {BookletForbiddenError} Si la sesión no es la del asesor vigente.
   */
  withdrawIncorrectBranch(bookletId: number): Observable<void> {
    return this.http
      .delete<void>(apiUrl(`/api/v1/booklets/${bookletId}/incorrect-branch`))
      .pipe(bookletDomainErrors());
  }

  /**
   * Descarga un archivo de un envío.
   *
   * @param fileId - Identificador del archivo (`SubmissionFileDto.fileId`).
   * @returns Observable con el contenido.
   */
  downloadFile(fileId: number): Observable<Blob> {
    return this.http
      .get(apiUrl(`/api/v1/files/${fileId}`), { responseType: 'blob' })
      .pipe(bookletDomainErrors());
  }
}
