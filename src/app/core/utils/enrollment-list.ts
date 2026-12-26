import {
  DestroyRef,
  type Signal,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { Observable, Subscription } from 'rxjs';

import { AuthSessionService } from '@core/services/auth-session.service';
import { OwnEnrollmentService } from '@core/services/own-enrollment.service';
import { isRetryableHttpError } from '@core/utils/http-error.utils';

/** Qué resolvió una lectura terminada. */
export interface EnrollmentListRead {
  /** Había un conflicto por verificar o la lista estaba desactualizada. */
  readonly recovering: boolean;
  /** Programación cuyo conflicto se verificó; `null` si no había. */
  readonly sessionId: number | null;
}

/** Programaciones de una pantalla, al día con las inscripciones propias. */
export interface EnrollmentList<S> {
  /** Últimas programaciones leídas; `undefined` si todavía no hay o se perdió el acceso. */
  readonly sessions: Signal<readonly S[] | undefined>;
  /** Primera lectura en curso, sin nada que mostrar. */
  readonly loading: Signal<boolean>;
  /** Cualquier lectura en curso. */
  readonly reading: Signal<boolean>;
  /** Fallo que dejó la pantalla sin programaciones. */
  readonly error: Signal<unknown>;
  /** La última actualización falló y se muestran los datos anteriores. */
  readonly outdated: Signal<boolean>;
  /** Programaciones con un conflicto que ninguna lectura verificó todavía. */
  readonly unverified: Signal<ReadonlySet<number>>;
  /** Programaciones sobre las que no se puede actuar: escritura en curso o sin verificar. */
  readonly blocked: Signal<ReadonlySet<number>>;
  /** Vuelve a leer; descarta la lectura en curso, que puede ser anterior al último cambio. */
  refresh(): void;
}

/**
 * Lee las programaciones de una pantalla y las mantiene al día con las inscripciones propias.
 * Requiere contexto de inyección.
 *
 * @remarks
 * Una escritura confirmada actualiza su programación sin otra lectura, salvo que haya una en curso.
 * Un conflicto obliga a leer de nuevo. Si esa lectura falla por red o 5xx, conserva los datos.
 *
 * @param options - `read` pide la lista; `onRead` avisa cuando una lectura cambió lo mostrado.
 */
export function enrollmentList<S extends { readonly id: number }>(options: {
  readonly read: () => Observable<readonly S[]>;
  readonly onRead?: (read: EnrollmentListRead) => void;
}): EnrollmentList<S> {
  const auth = inject(AuthSessionService);
  const enrollment = inject(OwnEnrollmentService);
  const sessions = signal<readonly S[] | undefined>(undefined);
  const reading = signal(false);
  const error = signal<unknown>(undefined);
  const outdated = signal(false);
  const unverified = signal<ReadonlySet<number>>(new Set());
  let current: Subscription | undefined;

  const settle = (items: readonly S[] | undefined, failure?: unknown): void => {
    const [sessionId = null] = unverified();
    const recovering = outdated() || sessionId !== null;
    sessions.set(items);
    error.set(failure);
    outdated.set(false);
    unverified.set(new Set());
    options.onRead?.({ recovering, sessionId });
  };

  const refresh = (): void => {
    current?.unsubscribe();
    reading.set(true);
    current = options.read().subscribe({
      next: (items) => {
        reading.set(false);
        settle(items);
      },
      error: (failure: unknown) => {
        reading.set(false);
        if (sessions() !== undefined && isRetryableHttpError(failure)) {
          outdated.set(true);
        } else {
          settle(undefined, failure);
        }
      },
    });
  };

  enrollment
    .outcomes<S>()
    .pipe(takeUntilDestroyed())
    .subscribe((outcome) => {
      if (outcome.result === 'confirmed') {
        const { session } = outcome;
        sessions.update((items) => items?.map((item) => (item.id === session.id ? session : item)));
        if (reading()) {
          refresh();
        }
      } else if (outcome.result === 'conflict') {
        unverified.update((ids) => new Set([...ids, outcome.sessionId]));
        refresh();
      }
    });

  // La lista lleva datos personales: al dejar una cuenta se descarta y se lee la de la siguiente.
  let owner = untracked(auth.currentUser)?.id;
  effect(() => {
    const next = auth.currentUser()?.id;
    const left = owner !== undefined && next !== owner;
    owner = next;
    if (left) {
      untracked(() => {
        sessions.set(undefined);
        error.set(undefined);
        outdated.set(false);
        unverified.set(new Set());
        refresh();
      });
    }
  });

  inject(DestroyRef).onDestroy(() => current?.unsubscribe());
  refresh();

  return {
    sessions: sessions.asReadonly(),
    loading: computed(() => reading() && sessions() === undefined),
    reading: reading.asReadonly(),
    error: error.asReadonly(),
    outdated: outdated.asReadonly(),
    unverified: unverified.asReadonly(),
    blocked: computed(() => new Set([...enrollment.pending(), ...unverified()])),
    refresh,
  };
}
