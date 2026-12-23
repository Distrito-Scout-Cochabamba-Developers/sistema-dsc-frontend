import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, InjectionToken, computed, inject, linkedSignal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  distinctUntilChanged,
  filter,
  fromEvent,
  map,
  merge,
  startWith,
  switchMap,
  takeUntil,
  tap,
  timer,
} from 'rxjs';

import type { UnreadNotificationsCount, UserNotification } from '@core/models/notification.models';
import { AuthSessionService } from '@core/services/auth-session.service';
import { apiUrl } from '@core/utils/api-url.utils';

/** Milisegundos entre consultas del contador de no leídas. */
export const NOTIFICATIONS_POLL_MS = new InjectionToken<number>('NOTIFICATIONS_POLL_MS', {
  providedIn: 'root',
  factory: () => 60_000,
});

/** Notificaciones que se piden por página. */
export const NOTIFICATIONS_PAGE_SIZE = 20;

const NOTIFICATIONS_URL = '/api/v1/me/notifications';

/** Página pedida: las más recientes o las anteriores a `beforeId`. */
type ListRequest = 'latest' | { readonly beforeId: number };

interface NotificationsState {
  readonly unreadCount: number;
  readonly items: readonly UserNotification[];
  readonly pending: 'latest' | 'older' | null;
  readonly hasOlder: boolean;
  readonly loadFailed: boolean;
}

const INITIAL_STATE: NotificationsState = {
  unreadCount: 0,
  items: [],
  pending: null,
  hasOlder: false,
  loadFailed: false,
};

/**
 * Notificaciones del usuario autenticado (singleton en `core`): contador, lista y lectura.
 *
 * @remarks
 * Consulta el contador cada `NOTIFICATIONS_POLL_MS` solo con sesión activa y pestaña visible. Al
 * cerrar sesión o cambiar de cuenta cancela lo pendiente y vacía el estado.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly auth = inject(AuthSessionService);
  private readonly pollMs = inject(NOTIFICATIONS_POLL_MS);

  private readonly userId = computed(() => this.auth.currentUser()?.id ?? null);

  private readonly userId$ = toObservable(this.userId);

  private readonly state = linkedSignal<number | null, NotificationsState>({
    source: this.userId,
    computation: () => INITIAL_STATE,
  });

  private readonly countRequests = new Subject<void>();
  private readonly listRequests = new Subject<ListRequest>();

  /** Cantidad de notificaciones sin leer. */
  readonly unreadCount = computed(() => this.state().unreadCount);

  /** Notificaciones cargadas, de la más reciente a la más antigua. */
  readonly notifications = computed(() => this.state().items);

  /** Primera carga en curso; un refresco conserva la lista visible. */
  readonly loading = computed(
    () => this.state().pending === 'latest' && this.state().items.length === 0,
  );

  /** Se están pidiendo notificaciones anteriores. */
  readonly loadingOlder = computed(() => this.state().pending === 'older');

  /** Hay una carga de la lista en curso: no se pueden pedir las anteriores. */
  readonly pagingBlocked = computed(() => this.state().pending !== null);

  /** Puede haber notificaciones anteriores a las cargadas. */
  readonly hasOlder = computed(() => this.state().hasOlder);

  /** La última carga de la lista falló. */
  readonly loadFailed = computed(() => this.state().loadFailed);

  constructor() {
    this.userId$
      .pipe(
        switchMap((userId) =>
          userId === null ? EMPTY : merge(this.pollWhileVisible(), this.serveListRequests()),
        ),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  /** Pide las notificaciones más recientes, sin ocultar las ya cargadas. */
  loadLatest(): void {
    this.patch({ pending: 'latest', loadFailed: false });
    this.listRequests.next('latest');
  }

  /**
   * Agrega al final las notificaciones anteriores a la última cargada. No hace nada con otra carga
   * en curso: la cancelaría y se perderían las recientes.
   */
  loadOlder(): void {
    const last = this.notifications().at(-1);
    if (!last || this.pagingBlocked()) {
      return;
    }
    this.patch({ pending: 'older', loadFailed: false });
    this.listRequests.next({ beforeId: last.id });
  }

  /**
   * Marca una notificación como leída y baja el contador de inmediato; si la API falla, lo revierte.
   * Si la sesión cambia antes de la respuesta, la descarta.
   *
   * @param id - Notificación cargada; no hace nada si ya estaba leída.
   */
  markAsRead(id: number): void {
    if (!this.notifications().some((item) => item.id === id && !item.isRead)) {
      return;
    }
    const userId = this.userId();
    this.setRead(id, true);
    this.http
      .post<void>(apiUrl(`${NOTIFICATIONS_URL}/${id}/read`), null)
      .pipe(takeUntil(this.userId$.pipe(filter((current) => current !== userId))))
      .subscribe({
        next: () => this.countRequests.next(),
        error: () => {
          this.setRead(id, false);
          this.countRequests.next();
        },
      });
  }

  private pollWhileVisible(): Observable<unknown> {
    return fromEvent(this.document, 'visibilitychange').pipe(
      startWith(null),
      map(() => this.document.visibilityState === 'visible'),
      distinctUntilChanged(),
      switchMap((visible) => (visible ? this.pollCount() : EMPTY)),
    );
  }

  private pollCount(): Observable<unknown> {
    const denied = new Subject<void>();
    return merge(timer(0, this.pollMs), this.countRequests).pipe(
      switchMap(() =>
        this.http
          .get<UnreadNotificationsCount>(apiUrl(`${NOTIFICATIONS_URL}/unread-count`))
          .pipe(
            tap(({ unreadCount }) => this.patch({ unreadCount })),
            catchError((error: unknown) => {
              // Token vencido o cuenta sin persona asociada: insistir no cambia la respuesta.
              if (error instanceof HttpErrorResponse && [401, 403].includes(error.status)) {
                denied.next();
              }
              return EMPTY;
            }),
          ),
      ),
      takeUntil(denied),
    );
  }

  private serveListRequests(): Observable<unknown> {
    return this.listRequests.pipe(
      switchMap((request) => {
        let params = new HttpParams().set('limit', NOTIFICATIONS_PAGE_SIZE);
        if (request !== 'latest') {
          params = params.set('beforeId', request.beforeId);
        }
        return this.http
          .get<readonly UserNotification[]>(apiUrl(NOTIFICATIONS_URL), { params })
          .pipe(
            tap((page) => this.showPage(request, page)),
            catchError(() => {
              this.patch({ pending: null, loadFailed: true });
              return EMPTY;
            }),
          );
      }),
    );
  }

  private showPage(request: ListRequest, page: readonly UserNotification[]): void {
    const current = this.notifications();
    // La página pudo pedirse antes de marcar una como leída.
    const read = new Set(current.filter(({ isRead }) => isRead).map(({ id }) => id));
    const items = page.map((item) => (read.has(item.id) ? { ...item, isRead: true } : item));
    this.patch({
      items: request === 'latest' ? items : [...current, ...items],
      pending: null,
      hasOlder: page.length === NOTIFICATIONS_PAGE_SIZE,
    });
  }

  private setRead(id: number, isRead: boolean): void {
    this.state.update((state) => ({
      ...state,
      items: state.items.map((item) => (item.id === id ? { ...item, isRead } : item)),
      unreadCount: Math.max(0, state.unreadCount + (isRead ? -1 : 1)),
    }));
  }

  private patch(change: Partial<NotificationsState>): void {
    this.state.update((state) => ({ ...state, ...change }));
  }
}
