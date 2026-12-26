import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal, untracked } from '@angular/core';
import { EMPTY, type Observable, ReplaySubject, Subject, catchError, map, of } from 'rxjs';

import { AuthSessionService } from '@core/services/auth-session.service';
import { apiUrl } from '@core/utils/api-url.utils';

const SESSIONS_PATH = '/api/v1/calendar/sessions';

/** Escritura sobre la inscripción propia. */
export type EnrollmentAction = 'enroll' | 'cancel';

interface EnrollmentWrite {
  readonly action: EnrollmentAction;
  readonly sessionId: number;
}

/** Escritura que el servidor confirmó, con la programación resultante. */
export interface ConfirmedEnrollment<S> extends EnrollmentWrite {
  readonly result: 'confirmed';
  readonly session: S;
}

/**
 * Escritura que el servidor no confirmó.
 *
 * @remarks
 * - `conflict`: la programación mostrada ya no corresponde a la del servidor.
 * - `unknown`: se perdió la respuesta; pudo guardarse.
 * - `failed`: el servidor la rechazó y lo mostrado sigue siendo válido.
 *
 * En los dos primeros casos el estado solo se conoce con una lectura nueva, nunca por `error`.
 */
export interface UnconfirmedEnrollment extends EnrollmentWrite {
  readonly result: 'conflict' | 'unknown' | 'failed';
  readonly error: unknown;
}

/** Cómo terminó una escritura. */
export type EnrollmentOutcome<S> = ConfirmedEnrollment<S> | UnconfirmedEnrollment;

interface Operation {
  readonly owner: number | null;
  readonly sessionId: number;
}

/**
 * Clasifica el error de una escritura.
 *
 * @param action - Escritura pedida; al cancelar, un 404 también es un conflicto.
 * @param error - Solo un 4xx asegura que no se guardó nada: con otro error pudo guardarse.
 */
function unconfirmedResult(
  action: EnrollmentAction,
  error: unknown,
): UnconfirmedEnrollment['result'] {
  if (!(error instanceof HttpErrorResponse) || error.status < 400 || error.status >= 500) {
    return 'unknown';
  }
  return error.status === 409 || (action === 'cancel' && error.status === 404)
    ? 'conflict'
    : 'failed';
}

/**
 * Coordina las inscripciones y cancelaciones propias en curso (singleton en `core`).
 *
 * @remarks
 * Una escritura continúa aunque se destruya la pantalla que la pidió, y su resultado se descarta si
 * al llegar la cuenta es otra. No guarda programaciones: cada pantalla mantiene su lista.
 */
@Injectable({ providedIn: 'root' })
export class OwnEnrollmentService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthSessionService);

  private readonly owner = computed(() => this.auth.currentUser()?.id ?? null);
  private readonly operations = signal<readonly Operation[]>([]);
  private readonly settled = new Subject<EnrollmentOutcome<unknown>>();

  /** Ids de las programaciones con una escritura en curso de la cuenta actual. */
  readonly pending = computed<ReadonlySet<number>>(
    () =>
      new Set(
        this.operations()
          .filter(({ owner }) => owner === this.owner())
          .map(({ sessionId }) => sessionId),
      ),
  );

  /**
   * Resultados de todas las escrituras de la cuenta actual, para las pantallas abiertas.
   *
   * @typeParam S - Programación, como la devuelve la API.
   */
  outcomes<S>(): Observable<EnrollmentOutcome<S>> {
    return this.settled.asObservable() as Observable<EnrollmentOutcome<S>>;
  }

  /**
   * Inscribe a la persona de la sesión en todas las sesiones de una programación.
   *
   * @typeParam S - Programación, como la devuelve la API.
   * @param sessionId - Id de la programación.
   * @returns El resultado, después de `outcomes`; vacío si ya había una escritura en curso o cambió
   * la cuenta. La petición no depende de que alguien se suscriba.
   */
  enroll<S>(sessionId: number): Observable<EnrollmentOutcome<S>> {
    return this.run(
      'enroll',
      sessionId,
      this.http
        .post<{ readonly session: S }>(apiUrl(`${SESSIONS_PATH}/${sessionId}/enrollments`), {})
        .pipe(map(({ session }) => session)),
    );
  }

  /**
   * Cancela la inscripción propia a una programación.
   *
   * @typeParam S - Programación, como la devuelve la API.
   * @param sessionId - Id de la programación.
   * @returns Igual que `enroll`.
   */
  cancel<S>(sessionId: number): Observable<EnrollmentOutcome<S>> {
    return this.run(
      'cancel',
      sessionId,
      this.http.delete<S>(apiUrl(`${SESSIONS_PATH}/${sessionId}/enrollments/me`)),
    );
  }

  private run<S>(
    action: EnrollmentAction,
    sessionId: number,
    request: Observable<S>,
  ): Observable<EnrollmentOutcome<S>> {
    if (untracked(this.pending).has(sessionId)) {
      return EMPTY;
    }
    const operation: Operation = { owner: untracked(this.owner), sessionId };
    const result = new ReplaySubject<EnrollmentOutcome<S>>(1);
    this.operations.update((operations) => [...operations, operation]);

    request
      .pipe(
        map((session): EnrollmentOutcome<S> => ({
          action,
          sessionId,
          result: 'confirmed',
          session,
        })),
        catchError((error: unknown) =>
          of<EnrollmentOutcome<S>>({
            action,
            sessionId,
            result: unconfirmedResult(action, error),
            error,
          }),
        ),
      )
      .subscribe((outcome) => {
        this.operations.update((operations) => operations.filter((item) => item !== operation));
        if (operation.owner === untracked(this.owner)) {
          this.settled.next(outcome);
          result.next(outcome);
        }
        result.complete();
      });
    return result.asObservable();
  }
}
