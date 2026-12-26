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
import {
  OwnEnrollmentService,
  type UnconfirmedEnrollment,
} from '@core/services/own-enrollment.service';
import { isAccessDenied } from '@core/utils/http-error.utils';

/** Qué resolvió una lectura correcta. */
export interface EnrollmentListRead {
  /** Había escrituras por verificar o la lista estaba desactualizada. */
  readonly recovering: boolean;
  /** Escrituras sin confirmar cuyo estado real ya muestra la lista. */
  readonly verified: readonly UnconfirmedEnrollment[];
}

/** Por qué se retiró la lista: cambió la cuenta o el servidor denegó el acceso. */
export type EnrollmentListWithdrawal = 'account' | 'access';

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
  /** Programaciones con una escritura sin confirmar que ninguna lectura verificó todavía. */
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
 * Un conflicto o una respuesta perdida obligan a leer de nuevo. Si esa lectura falla, conserva los
 * datos, salvo que se haya perdido el acceso.
 *
 * @param options - `read` pide la lista; `onRead` avisa de cada lectura correcta y `onWithdraw`,
 * cuando se retira la lista mostrada.
 */
export function enrollmentList<S extends { readonly id: number }>(options: {
  readonly read: () => Observable<readonly S[]>;
  readonly onRead?: (read: EnrollmentListRead) => void;
  readonly onWithdraw?: (cause: EnrollmentListWithdrawal) => void;
}): EnrollmentList<S> {
  const auth = inject(AuthSessionService);
  const enrollment = inject(OwnEnrollmentService);
  const sessions = signal<readonly S[] | undefined>(undefined);
  const reading = signal(false);
  const error = signal<unknown>(undefined);
  const outdated = signal(false);
  const unverified = signal<readonly UnconfirmedEnrollment[]>([]);
  const unverifiedIds = computed(() => new Set(unverified().map(({ sessionId }) => sessionId)));
  let current: Subscription | undefined;

  const show = (items: readonly S[] | undefined, failure?: unknown): void => {
    sessions.set(items);
    error.set(failure);
    outdated.set(false);
  };

  const refresh = (): void => {
    current?.unsubscribe();
    reading.set(true);
    current = options.read().subscribe({
      next: (items) => {
        reading.set(false);
        const verified = unverified();
        const recovering = outdated() || verified.length > 0;
        show(items);
        unverified.set([]);
        options.onRead?.({ recovering, verified });
      },
      error: (failure: unknown) => {
        reading.set(false);
        const shown = sessions() !== undefined;
        if (shown && !isAccessDenied(failure)) {
          outdated.set(true);
          return;
        }
        show(undefined, failure);
        if (shown) {
          options.onWithdraw?.('access');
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
      } else if (outcome.result !== 'failed') {
        unverified.update((writes) => [...writes, outcome]);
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
        show(undefined);
        unverified.set([]);
        options.onWithdraw?.('account');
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
    unverified: unverifiedIds,
    blocked: computed(() => new Set([...enrollment.pending(), ...unverifiedIds()])),
    refresh,
  };
}
