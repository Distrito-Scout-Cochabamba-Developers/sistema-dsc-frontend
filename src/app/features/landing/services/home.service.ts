import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { type Observable, catchError, forkJoin, map, of, throwError } from 'rxjs';

import { BOOKLET_SUPERVISION_ROLES, LEVEL_CONFIRMATION_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { apiUrl } from '@core/utils/api-url.utils';

import type {
  HomeBooklets,
  HomeEnrollment,
  HomeSession,
  HomeTask,
  HomeTrainingHistory,
} from '../home.models';

const SESSIONS_PATH = '/api/v1/calendar/sessions';

interface AdvisorySummary {
  readonly status: string;
  readonly bookletId: number;
  readonly nextSubmission?: object | null;
}

interface AssignmentSummary {
  readonly status: string;
  readonly pendingSubmissionId?: number | null;
}

interface TrackingSummary {
  readonly items: readonly { readonly alerts: readonly string[] }[];
}

/** Una sesión sin dirigente asociado responde 403 o 404: no hay datos, no es un fallo. */
function emptyWithoutLeader<T>(empty: T) {
  return catchError<T, Observable<T>>((error: unknown) =>
    error instanceof HttpErrorResponse && (error.status === 403 || error.status === 404)
      ? of(empty)
      : throwError(() => error),
  );
}

function countTask(
  id: string,
  count: number,
  one: string,
  many: string,
  path: string,
): readonly HomeTask[] {
  return count > 0 ? [{ id, text: `${count} ${count === 1 ? one : many}`, path }] : [];
}

/**
 * Reúne los datos de la portada y gestiona las inscripciones de la persona de la sesión.
 *
 * @remarks
 * Usa modelos mínimos propios para no depender de otras features.
 */
@Injectable({ providedIn: 'root' })
export class HomeService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthSessionService);

  /** Programaciones que terminan hoy o después, de la más cercana a la más lejana. */
  getUpcomingSessions(): Observable<readonly HomeSession[]> {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const from = startOfToday.getTime();

    return this.http
      .get<readonly HomeSession[]>(apiUrl(SESSIONS_PATH))
      .pipe(
        map((sessions) =>
          sessions
            .filter(
              ({ status, endsAt }) =>
                status !== 'CANCELLED' && status !== 'FINISHED' && Date.parse(endsAt) >= from,
            )
            .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.id - b.id),
        ),
      );
  }

  /**
   * Inscribe a la persona de la sesión en todas las sesiones de una programación.
   *
   * @param sessionId - Id de la programación.
   * @returns La inscripción con la programación actualizada; 409 si ya no se puede inscribir.
   */
  enroll(sessionId: number): Observable<HomeEnrollment> {
    return this.http.post<HomeEnrollment>(apiUrl(`${SESSIONS_PATH}/${sessionId}/enrollments`), {});
  }

  /**
   * Cancela la inscripción propia a una programación.
   *
   * @param sessionId - Id de la programación.
   * @returns La programación actualizada; 404 si no hay inscripción, 409 si ya no se puede cancelar.
   */
  cancelEnrollment(sessionId: number): Observable<HomeSession> {
    return this.http.delete<HomeSession>(apiUrl(`${SESSIONS_PATH}/${sessionId}/enrollments/me`));
  }

  /** Cuadernillos propios; `null` si la cuenta no tiene un dirigente asociado. */
  getMyBooklets(): Observable<HomeBooklets | null> {
    return this.http
      .get<HomeBooklets | null>(apiUrl('/api/v1/me/booklets'))
      .pipe(emptyWithoutLeader<HomeBooklets | null>(null));
  }

  /** Historial formativo propio; `null` si la cuenta no tiene un dirigente asociado. */
  getMyHistory(): Observable<HomeTrainingHistory | null> {
    return this.http
      .get<HomeTrainingHistory | null>(apiUrl('/api/v1/me/training-history'))
      .pipe(emptyWithoutLeader<HomeTrainingHistory | null>(null));
  }

  /** Tareas que esperan a la persona de la sesión, en orden de importancia. */
  getTasks(): Observable<readonly HomeTask[]> {
    return forkJoin([
      this.reviewTasks(),
      this.advisoryTasks(),
      this.auth.hasAnyRole(...LEVEL_CONFIRMATION_ROLES) ? this.confirmationTasks() : of([]),
      this.auth.hasAnyRole(...BOOKLET_SUPERVISION_ROLES) ? this.alertTasks() : of([]),
    ]).pipe(map((groups) => groups.flat()));
  }

  private reviewTasks(): Observable<readonly HomeTask[]> {
    return this.http
      .get<readonly AssignmentSummary[]>(apiUrl('/api/v1/me/review-assignments'))
      .pipe(
        emptyWithoutLeader<readonly AssignmentSummary[]>([]),
        map((assignments) => {
          const toReview = assignments.filter(
            ({ status, pendingSubmissionId }) => status === 'ACCEPTED' && pendingSubmissionId,
          );
          const [only] = toReview;
          return [
            ...countTask(
              'submissions-to-review',
              toReview.length,
              'envío por revisar',
              'envíos por revisar',
              toReview.length === 1 && only
                ? `/formacion/revisiones/${only.pendingSubmissionId}`
                : '/formacion/revisiones',
            ),
            ...countTask(
              'review-assignments',
              assignments.filter(({ status }) => status === 'PENDING').length,
              'asignación de revisión por responder',
              'asignaciones de revisión por responder',
              '/formacion/revisiones',
            ),
          ];
        }),
      );
  }

  private advisoryTasks(): Observable<readonly HomeTask[]> {
    return this.http.get<readonly AdvisorySummary[]>(apiUrl('/api/v1/me/advisories')).pipe(
      emptyWithoutLeader<readonly AdvisorySummary[]>([]),
      map((advisories) => {
        const toSend = advisories.filter(({ nextSubmission }) => nextSubmission);
        const [only] = toSend;
        return [
          ...countTask(
            'submissions-to-send',
            toSend.length,
            'envío por hacer',
            'envíos por hacer',
            toSend.length === 1 && only
              ? `/formacion/cuadernillo/${only.bookletId}/envios`
              : '/formacion/asesorias',
          ),
          ...countTask(
            'advisory-requests',
            advisories.filter(({ status }) => status === 'REQUESTED').length,
            'solicitud de asesoría por responder',
            'solicitudes de asesoría por responder',
            '/formacion/asesorias',
          ),
        ];
      }),
    );
  }

  private confirmationTasks(): Observable<readonly HomeTask[]> {
    return this.http
      .get<readonly unknown[]>(apiUrl('/api/v1/level-confirmations/pending'))
      .pipe(
        map((pending) =>
          countTask(
            'level-confirmations',
            pending.length,
            'nivel por confirmar',
            'niveles por confirmar',
            '/formacion/confirmacion-niveles',
          ),
        ),
      );
  }

  private alertTasks(): Observable<readonly HomeTask[]> {
    return this.http
      .get<TrackingSummary>(apiUrl('/api/v1/booklets/tracking'))
      .pipe(
        map(({ items }) =>
          countTask(
            'booklet-alerts',
            items.filter(({ alerts }) => alerts.length > 0).length,
            'cuadernillo con alertas',
            'cuadernillos con alertas',
            '/formacion/seguimiento',
          ),
        ),
      );
  }
}
