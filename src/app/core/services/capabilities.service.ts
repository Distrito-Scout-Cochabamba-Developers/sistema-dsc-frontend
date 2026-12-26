import { HttpClient } from '@angular/common/http';
import { type ResourceRef, type Signal, Injectable, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';

import type { MyCapabilities } from '@core/models/capabilities.models';
import { AuthSessionService } from '@core/services/auth-session.service';
import { apiUrl } from '@core/utils/api-url.utils';

const NONE: MyCapabilities = { canAdvise: false, canReview: false, canTakeAttendance: false };

/**
 * Funciones del usuario autenticado que no dan un rol: asesorar, revisar y anotar asistencia.
 *
 * @remarks
 * Solo orienta la navegación; las rutas y la API deciden el acceso. Se carga una vez por usuario.
 * Mientras carga o si falla, todo es `false` y no se avisa.
 */
@Injectable({ providedIn: 'root' })
export class CapabilitiesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthSessionService);

  private readonly userId = computed(() => this.auth.currentUser()?.id);

  private readonly resource: ResourceRef<MyCapabilities | undefined> = rxResource({
    params: () => this.userId(),
    stream: () => {
      const known = this.current();
      return this.http
        .get<MyCapabilities>(apiUrl('/api/v1/me/capabilities'))
        .pipe(catchError(() => of(known)));
    },
  });

  private readonly current: Signal<MyCapabilities> = computed(() =>
    this.resource.hasValue() ? this.resource.value() : NONE,
  );

  readonly canAdvise = computed(() => this.current().canAdvise === true);
  readonly canReview = computed(() => this.current().canReview === true);
  readonly canTakeAttendance = computed(() => this.current().canTakeAttendance === true);

  /** Vuelve a consultar sin ocultar lo ya conocido; si falla, lo conserva. */
  refresh(): void {
    this.resource.reload();
  }
}
