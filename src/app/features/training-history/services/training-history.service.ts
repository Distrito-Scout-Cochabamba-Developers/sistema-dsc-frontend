import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, OperatorFunction, catchError, throwError } from 'rxjs';

import { apiUrl } from '@core/utils/api-url.utils';

import { toTrainingHistoryError } from '../training-history.errors';
import type {
  LeaderSearchResultDto,
  PriorModuleRecordDto,
  RegisterPriorModuleDto,
  TrainingHistoryDto,
  UploadedFileDto,
} from '../training-history.models';

const CERTIFICATE_PURPOSE = 'PRIOR_MODULE_CERTIFICATE';
const DEFAULT_SEARCH_LIMIT = 10;

/** Relanza los errores HTTP del contrato como errores de dominio del historial formativo. */
function domainErrors<T>(): OperatorFunction<T, T> {
  return catchError((error: unknown) => throwError(() => toTrainingHistoryError(error)));
}

/** Consume la API del historial formativo del dirigente. */
@Injectable({ providedIn: 'root' })
export class TrainingHistoryService {
  private readonly http = inject(HttpClient);

  /**
   * Obtiene el historial formativo del dirigente autenticado.
   *
   * @returns Observable con niveles y módulos.
   * @throws {TrainingLeaderNotFoundError} Si la sesión no tiene dirigente asociado.
   */
  getMyHistory(): Observable<TrainingHistoryDto> {
    return this.http
      .get<TrainingHistoryDto>(apiUrl('/api/v1/me/training-history'))
      .pipe(domainErrors());
  }

  /**
   * Obtiene el historial formativo de un dirigente; solo para su dueño y los lectores autorizados.
   *
   * @param personId - Identificador del dirigente.
   * @returns Observable con niveles y módulos.
   * @throws {TrainingHistoryForbiddenError} Si la sesión no puede ver ese historial.
   * @throws {TrainingLeaderNotFoundError} Si el dirigente no existe.
   */
  getLeaderHistory(personId: number): Observable<TrainingHistoryDto> {
    return this.http
      .get<TrainingHistoryDto>(apiUrl(`/api/v1/leaders/${personId}/training-history`))
      .pipe(domainErrors());
  }

  /**
   * Sube el certificado de un módulo previo (paso 1 del registro manual).
   *
   * @param file - PDF, JPEG o PNG de hasta `MAX_FILE_SIZE_MB`.
   * @returns Observable con el archivo subido; su `id` va en `certificateFileId`.
   */
  uploadCertificate(file: File): Observable<UploadedFileDto> {
    const form = new FormData();
    form.append('file', file);
    form.append('purpose', CERTIFICATE_PURPOSE);
    return this.http.post<UploadedFileDto>(apiUrl('/api/v1/files'), form);
  }

  /**
   * Registra a mano un módulo aprobado antes del sistema (paso 2 del registro manual).
   *
   * @param personId - Identificador del dirigente.
   * @param payload - Módulo, fecha de aprobación, certificado subido y observaciones.
   * @returns Observable con el registro creado.
   * @throws {CertificateRequiredError} Si falta el certificado.
   * @throws {InvalidCertificateError} Si el certificado no es válido.
   * @throws {CertificateAlreadyUsedError} Si el certificado ya se usó.
   * @throws {ApprovalDateInFutureError} Si la fecha de aprobación es futura.
   * @throws {PriorModuleNotFoundError} Si el módulo no existe o está inactivo.
   * @throws {DuplicatePriorModuleError} Si ya existe el mismo módulo con la misma fecha.
   * @throws {TrainingLeaderNotFoundError} Si el dirigente no existe.
   * @throws {TrainingHistoryForbiddenError} Si la sesión no puede registrar módulos previos.
   */
  registerPriorModule(
    personId: number,
    payload: RegisterPriorModuleDto,
  ): Observable<PriorModuleRecordDto> {
    return this.http
      .post<PriorModuleRecordDto>(apiUrl(`/api/v1/leaders/${personId}/prior-modules`), payload)
      .pipe(domainErrors());
  }

  /**
   * Busca dirigentes por Carnet de Identidad (prefijo) o nombre (contiene); solo para lectores
   * autorizados del historial formativo.
   *
   * @param search - Texto de búsqueda, mínimo 3 caracteres sin contar espacios de los extremos.
   * @param limit - Máximo de resultados.
   * @returns Observable con los dirigentes encontrados.
   * @throws {LeaderSearchTooShortError} Si la búsqueda es demasiado corta.
   * @throws {TrainingHistoryForbiddenError} Si la sesión no es lectora del historial formativo.
   */
  searchLeaders(
    search: string,
    limit: number = DEFAULT_SEARCH_LIMIT,
  ): Observable<readonly LeaderSearchResultDto[]> {
    const params = new HttpParams().set('search', search.trim()).set('limit', limit);
    return this.http
      .get<readonly LeaderSearchResultDto[]>(apiUrl('/api/v1/training-history/leaders'), { params })
      .pipe(domainErrors());
  }
}
