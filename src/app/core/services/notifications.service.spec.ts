import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  type TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import type { UserNotification } from '@core/models/notification.models';
import { AuthSessionService } from '@core/services/auth-session.service';

import {
  NOTIFICATIONS_PAGE_SIZE,
  NOTIFICATIONS_POLL_MS,
  NotificationsService,
} from './notifications.service';

const COUNT_URL = '/api/v1/me/notifications/unread-count';
const LIST_URL = '/api/v1/me/notifications';
const POLL_MS = 1000;

function notification(id: number, isRead = false): UserNotification {
  return {
    id,
    type: 'ADVISORY_REQUESTED',
    text: `Notificación ${id}`,
    link: `/formacion/asesorias?solicitud=${id}`,
    createdAt: '2026-12-20T14:00:00Z',
    isRead,
  };
}

/** Página completa, de `fromId` hacia atrás. */
function fullPage(fromId: number): UserNotification[] {
  return Array.from({ length: NOTIFICATIONS_PAGE_SIZE }, (_, index) => notification(fromId - index));
}

describe('NotificationsService', () => {
  let service: NotificationsService;
  let auth: AuthSessionService;
  let http: HttpTestingController;
  let visibility: DocumentVisibilityState;

  beforeEach(() => {
    vi.useFakeTimers();
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: NOTIFICATIONS_POLL_MS, useValue: POLL_MS },
      ],
    });
    auth = TestBed.inject(AuthSessionService);
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(NotificationsService);
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function elapse(ms = 0): Promise<void> {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(ms);
    TestBed.tick();
  }

  async function signIn(id = 1): Promise<void> {
    auth.applyAuthenticatedProfile({
      id,
      personId: id,
      username: `u${id}`,
      email: `u${id}@example.test`,
      roles: [],
      displayName: `u${id}`,
    });
    await elapse();
  }

  async function signInWithCount(unreadCount: number): Promise<void> {
    await signIn();
    http.expectOne(COUNT_URL).flush({ unreadCount });
  }

  async function setVisibility(state: DocumentVisibilityState): Promise<void> {
    visibility = state;
    document.dispatchEvent(new Event('visibilitychange'));
    await elapse();
  }

  function listRequest(): TestRequest {
    return http.expectOne((request) => request.url === LIST_URL);
  }

  function loadLatest(items: readonly UserNotification[]): void {
    service.loadLatest();
    listRequest().flush(items);
  }

  function ids(): number[] {
    return service.notifications().map(({ id }) => id);
  }

  describe('consulta periódica del contador', () => {
    it('sin sesión no consulta', async () => {
      await elapse(POLL_MS * 3);

      http.expectNone(COUNT_URL);
      expect(service.unreadCount()).toBe(0);
    });

    it('con sesión consulta al empezar y en cada intervalo', async () => {
      await signInWithCount(2);
      expect(service.unreadCount()).toBe(2);

      await elapse(POLL_MS - 1);
      http.expectNone(COUNT_URL);

      await elapse(1);
      http.expectOne(COUNT_URL).flush({ unreadCount: 5 });
      expect(service.unreadCount()).toBe(5);
    });

    it('un fallo pasajero conserva el contador y no detiene la consulta', async () => {
      await signInWithCount(2);

      await elapse(POLL_MS);
      http.expectOne(COUNT_URL).flush(null, { status: 503, statusText: 'Unavailable' });
      expect(service.unreadCount()).toBe(2);

      await elapse(POLL_MS);
      http.expectOne(COUNT_URL).flush({ unreadCount: 3 });
      expect(service.unreadCount()).toBe(3);
    });

    it.each([401, 403])('deja de consultar si la API responde %i', async (status) => {
      await signIn();
      http.expectOne(COUNT_URL).flush(null, { status, statusText: 'Denied' });

      await elapse(POLL_MS * 3);

      http.expectNone(COUNT_URL);
    });

    it('se pausa con la pestaña oculta y consulta de inmediato al volver', async () => {
      await signInWithCount(1);

      await setVisibility('hidden');
      await elapse(POLL_MS * 3);
      http.expectNone(COUNT_URL);

      await setVisibility('visible');
      http.expectOne(COUNT_URL).flush({ unreadCount: 4 });
      expect(service.unreadCount()).toBe(4);
    });

    it('al cerrar sesión se detiene, cancela lo pendiente y olvida las notificaciones', async () => {
      await signInWithCount(3);
      loadLatest([notification(9)]);
      await elapse(POLL_MS);
      const pending = http.expectOne(COUNT_URL);

      auth.clearSession();
      expect(service.unreadCount()).toBe(0);
      expect(service.notifications()).toEqual([]);

      await elapse(POLL_MS * 3);
      expect(pending.cancelled).toBe(true);
      http.expectNone(COUNT_URL);
    });

    it('no muestra a otra cuenta la lista pedida por la anterior', async () => {
      await signInWithCount(3);
      service.loadLatest();
      const previous = listRequest();

      await signIn(2);
      http.expectOne(COUNT_URL).flush({ unreadCount: 0 });

      expect(previous.cancelled).toBe(true);
      expect(service.notifications()).toEqual([]);
      expect(service.loading()).toBe(false);
    });
  });

  describe('marcar como leída', () => {
    it('actualiza el contador y la notificación, y confirma el contador con la API', async () => {
      await signInWithCount(2);
      loadLatest([notification(9), notification(8)]);

      service.markAsRead(9);

      expect(service.unreadCount()).toBe(1);
      expect(service.notifications().map(({ isRead }) => isRead)).toEqual([true, false]);
      http.expectOne({ method: 'POST', url: `${LIST_URL}/9/read` }).flush(null);
      await elapse();
      http.expectOne(COUNT_URL).flush({ unreadCount: 1 });
      expect(service.unreadCount()).toBe(1);
    });

    it('no repite la petición de una ya leída', async () => {
      await signInWithCount(1);
      loadLatest([notification(9, true)]);

      service.markAsRead(9);

      http.expectNone(`${LIST_URL}/9/read`);
      expect(service.unreadCount()).toBe(1);
    });

    it('si falla, vuelve a mostrarla sin leer y recupera el contador real', async () => {
      await signInWithCount(2);
      loadLatest([notification(9)]);

      service.markAsRead(9);
      http
        .expectOne(`${LIST_URL}/9/read`)
        .flush(null, { status: 500, statusText: 'Server Error' });
      await elapse();
      http.expectOne(COUNT_URL).flush({ unreadCount: 2 });

      expect(service.notifications()[0]?.isRead).toBe(false);
      expect(service.unreadCount()).toBe(2);
    });

    it.each([204, 500])(
      'una respuesta %i que llega tras cambiar de cuenta no toca la nueva sesión',
      async (status) => {
        await signInWithCount(2);
        loadLatest([notification(9)]);
        service.markAsRead(9);
        const late = http.expectOne(`${LIST_URL}/9/read`);

        await signIn(2);
        http.expectOne(COUNT_URL).flush({ unreadCount: 5 });
        if (!late.cancelled) {
          late.flush(null, { status, statusText: 'Late' });
        }
        await elapse();

        expect(service.unreadCount()).toBe(5);
        http.expectNone(COUNT_URL);
      },
    );

    it('una lista pedida antes no devuelve a «sin leer» lo ya leído', async () => {
      await signInWithCount(1);
      loadLatest([notification(9)]);
      service.loadLatest();
      const stale = listRequest();

      service.markAsRead(9);
      http.expectOne(`${LIST_URL}/9/read`).flush(null);
      stale.flush([notification(9)]);
      await elapse();
      http.expectOne(COUNT_URL).flush({ unreadCount: 0 });

      expect(service.notifications()[0]?.isRead).toBe(true);
    });
  });

  describe('listado', () => {
    beforeEach(() => signInWithCount(0));

    it('carga las más recientes y conserva las visibles al refrescar', () => {
      service.loadLatest();
      expect(service.loading()).toBe(true);
      const request = listRequest();
      expect(request.request.params.get('limit')).toBe(String(NOTIFICATIONS_PAGE_SIZE));
      expect(request.request.params.has('beforeId')).toBe(false);
      request.flush([notification(9)]);
      expect(service.loading()).toBe(false);
      expect(service.hasOlder()).toBe(false);

      service.loadLatest();
      expect(service.loading()).toBe(false);
      expect(ids()).toEqual([9]);
      listRequest().flush([notification(10), notification(9)]);
      expect(ids()).toEqual([10, 9]);
    });

    it('pide las anteriores con el id de la última y las agrega al final', () => {
      loadLatest(fullPage(100));
      expect(service.hasOlder()).toBe(true);
      const lastId = ids().at(-1)!;

      service.loadOlder();
      expect(service.loadingOlder()).toBe(true);
      const request = listRequest();
      expect(request.request.params.get('beforeId')).toBe(String(lastId));
      request.flush([notification(lastId - 1)]);

      expect(ids().at(-1)).toBe(lastId - 1);
      expect(ids()).toHaveLength(NOTIFICATIONS_PAGE_SIZE + 1);
      expect(service.loadingOlder()).toBe(false);
      expect(service.hasOlder()).toBe(false);
    });

    it('no pide las anteriores mientras se cargan las recientes', () => {
      loadLatest(fullPage(100));
      service.loadLatest();
      const latest = listRequest();

      service.loadOlder();

      expect(latest.cancelled).toBe(false);
      latest.flush(fullPage(101));
      expect(ids()[0]).toBe(101);
    });

    it('informa el fallo, conserva lo cargado y permite reintentar', () => {
      loadLatest(fullPage(100));

      service.loadOlder();
      listRequest().flush(null, { status: 500, statusText: 'Server Error' });
      expect(service.loadFailed()).toBe(true);
      expect(ids()).toHaveLength(NOTIFICATIONS_PAGE_SIZE);
      expect(service.hasOlder()).toBe(true);

      service.loadOlder();
      expect(service.loadFailed()).toBe(false);
      listRequest().flush([]);
      expect(service.hasOlder()).toBe(false);
    });
  });
});
