import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, OperatorFunction, catchError, map, throwError } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import { toTrainingHistoryError } from '../training-history.errors';
import type {
  GrantTrainingLevelDto,
  LeaderTrainingLevelDto,
  TrainingLevelCatalogItemDto,
  UploadedFileDto,
} from '../training-history.models';

const CERTIFICATE_PURPOSE = 'TRAINING_LEVEL_CERTIFICATE';

/** Relanza los errores HTTP del contrato como errores de dominio del historial formativo. */
function domainErrors<T>(): OperatorFunction<T, T> {
  return catchError((error: unknown) => throwError(() => toTrainingHistoryError(error)));
}

/** Consume la API de niveles otorgados: lista, registro y retiro manual. */
@Injectable({ providedIn: 'root' })
export class TrainingLevelGrantsService {
  private readonly http = inject(HttpClient);

  /**
   * Lista los niveles otorgados a un dirigente, vigentes primero e incluidos los retirados.
   *
   * @param personId - Identificador del dirigente.
   * @returns Observable con los niveles; vacío si no tiene ninguno.
   * @throws {TrainingHistoryForbiddenError} Si la sesión no puede ver esos niveles.
   * @throws {TrainingLeaderNotFoundError} Si el dirigente no existe.
   */
  listLevels(personId: number): Observable<readonly LeaderTrainingLevelDto[]> {
    return this.http
      .get<readonly LeaderTrainingLevelDto[]>(levelsUrl(personId))
      .pipe(domainErrors());
  }

  /**
   * Obtiene los niveles activos del catálogo, de todas las líneas; los inactivos no pueden otorgarse.
   *
   * @returns Observable con los niveles ordenados por nombre.
   */
  listGrantableLevels(): Observable<readonly TrainingLevelCatalogItemDto[]> {
    return this.http
      .get<readonly TrainingLevelCatalogItemDto[]>(apiUrl('/api/v1/training-levels'))
      .pipe(map((levels) => levels.filter((level) => level.isActive)));
  }

  /**
   * Sube el certificado de respaldo de un nivel, antes de registrarlo.
   *
   * @param file - PDF o imagen.
   * @returns Observable con el archivo subido; su `id` va en `certificateFileId`.
   */
  uploadCertificate(file: File): Observable<UploadedFileDto> {
    const form = new FormData();
    form.append('file', file);
    form.append('purpose', CERTIFICATE_PURPOSE);
    return this.http.post<UploadedFileDto>(apiUrl('/api/v1/files'), form);
  }

  /**
   * Registra a mano un nivel que el dirigente ya obtuvo.
   *
   * @param personId - Identificador del dirigente.
   * @param payload - Nivel, fecha de obtención, certificado subido y observaciones.
   * @returns Observable con el nivel otorgado.
   * @throws {GrantedOnInFutureError} Si la fecha de obtención es futura.
   * @throws {LevelNotFoundError} Si el nivel no existe o está inactivo.
   * @throws {InvalidCertificateError} Si el certificado no es válido.
   * @throws {CertificateAlreadyUsedError} Si el certificado ya se usó.
   * @throws {LevelAlreadyGrantedError} Si el dirigente ya tiene vigente ese nivel.
   * @throws {TrainingLeaderNotFoundError} Si el dirigente no existe.
   * @throws {TrainingHistoryForbiddenError} Si la sesión no puede registrar niveles.
   */
  grantLevel(personId: number, payload: GrantTrainingLevelDto): Observable<LeaderTrainingLevelDto> {
    return this.http
      .post<LeaderTrainingLevelDto>(levelsUrl(personId), payload)
      .pipe(domainErrors());
  }

  /**
   * Retira un nivel vigente, sea cual sea su origen; el nivel se conserva con los datos del retiro.
   *
   * @param personId - Identificador del dirigente.
   * @param grantId - `id` del nivel otorgado.
   * @param reason - Motivo, de 1 a `WITHDRAWAL_REASON_MAX_LENGTH` caracteres.
   * @returns Observable con el nivel retirado.
   * @throws {WithdrawalReasonRequiredError} Si el motivo está vacío.
   * @throws {WithdrawalReasonTooLongError} Si el motivo supera el máximo.
   * @throws {GrantNotFoundError} Si el nivel no existe o es de otro dirigente.
   * @throws {LevelAlreadyWithdrawnError} Si el nivel ya estaba retirado.
   * @throws {TrainingLeaderNotFoundError} Si el dirigente no existe.
   * @throws {TrainingHistoryForbiddenError} Si la sesión no puede retirar niveles.
   */
  withdrawLevel(
    personId: number,
    grantId: number,
    reason: string,
  ): Observable<LeaderTrainingLevelDto> {
    return this.http
      .post<LeaderTrainingLevelDto>(`${levelsUrl(personId)}/${grantId}/withdrawal`, { reason })
      .pipe(domainErrors());
  }
}

function levelsUrl(personId: number): string {
  return apiUrl(`/api/v1/leaders/${personId}/training-levels`);
}
