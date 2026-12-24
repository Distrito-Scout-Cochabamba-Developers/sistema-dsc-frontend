/**
 * Catálogo de módulos de formación (`GET /api/v1/training-modules`).
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { apiUrl } from '@core/utils/api-url.utils';

/** Lectura del catálogo para cualquier usuario autenticado. */
@Injectable({ providedIn: 'root' })
export class TrainingModulesService {
  private readonly http = inject(HttpClient);

  /** Lista los módulos ordenados por nombre. */
  list(): Observable<readonly TrainingModuleApiDto[]> {
    return this.http.get<TrainingModuleApiDto[]>(apiUrl('/api/v1/training-modules'));
  }
}
