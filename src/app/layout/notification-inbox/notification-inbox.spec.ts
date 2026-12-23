import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import type { UserNotification } from '@core/models/notification.models';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NOTIFICATIONS_PAGE_SIZE } from '@core/services/notifications.service';

import { NotificationInbox } from './notification-inbox';

const LIST_URL = '/api/v1/me/notifications';
const COUNT_URL = `${LIST_URL}/unread-count`;

@Component({ template: '' })
class BlankPage {}

function notification(id: number, change: Partial<UserNotification> = {}): UserNotification {
  return {
    id,
    type: 'ADVISORY_REQUESTED',
    text: `Notificación ${id}`,
    link: `/formacion/asesorias?solicitud=${id}`,
    createdAt: '2026-12-20T14:00:00Z',
    isRead: false,
    ...change,
  };
}

describe('NotificationInbox', () => {
  let fixture: ComponentFixture<NotificationInbox>;
  let root: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', component: BlankPage }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'ana',
      email: 'ana@example.test',
      roles: [],
      displayName: 'ana',
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(NotificationInbox);
    root = fixture.nativeElement as HTMLElement;
    await settle();
    http.expectOne(COUNT_URL).flush({ unreadCount: 2 });
    await settle();
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  }

  function byTestId(testId: string): HTMLElement | null {
    return root.querySelector(`[data-testid="${testId}"]`);
  }

  function links(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="notification-bell-link"]'));
  }

  async function click(element: HTMLElement): Promise<void> {
    element.click();
    await settle();
  }

  async function openPanel(items: readonly UserNotification[]): Promise<void> {
    await click(byTestId('notification-bell-trigger')!);
    http.expectOne((request) => request.url === LIST_URL).flush(items);
    await settle();
  }

  it('muestra el contador y solo pide la lista al abrir la bandeja', async () => {
    expect(byTestId('notification-bell-count')?.textContent?.trim()).toBe('2');
    http.expectNone((request) => request.url === LIST_URL);

    await openPanel([notification(9), notification(8)]);

    expect(links()).toHaveLength(2);
  });

  it('abrir una la marca como leída, baja el contador y navega con sus query params', async () => {
    await openPanel([notification(9)]);

    await click(links()[0]!);

    http.expectOne({ method: 'POST', url: `${LIST_URL}/9/read` }).flush(null);
    expect(byTestId('notification-bell-count')?.textContent?.trim()).toBe('1');
    await settle();
    http.expectOne(COUNT_URL).flush({ unreadCount: 1 });
    expect(TestBed.inject(Router).url).toBe('/formacion/asesorias?solicitud=9');
  });

  it('abrir una ya leída navega sin volver a marcarla', async () => {
    await openPanel([notification(9, { isRead: true })]);

    await click(links()[0]!);

    http.expectNone(`${LIST_URL}/9/read`);
    expect(TestBed.inject(Router).url).toBe('/formacion/asesorias?solicitud=9');
  });

  it.each(['https://evil.example/a', '//evil.example', 'javascript:alert(1)', null])(
    'con el enlace %s no ofrece destino ni navega, pero la marca como leída',
    async (link) => {
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
      await openPanel([notification(9, { link })]);
      expect(links()[0]!.hasAttribute('href')).toBe(false);

      await click(links()[0]!);

      http.expectOne(`${LIST_URL}/9/read`).flush(null);
      await settle();
      http.expectOne(COUNT_URL).flush({ unreadCount: 1 });
      expect(navigate).not.toHaveBeenCalled();
    },
  );

  it('marca como leída sin navegar desde el botón de la notificación', async () => {
    await openPanel([notification(9)]);

    await click(byTestId('notification-bell-mark-read')!);

    http.expectOne(`${LIST_URL}/9/read`).flush(null);
    await settle();
    http.expectOne(COUNT_URL).flush({ unreadCount: 1 });
    expect(TestBed.inject(Router).url).toBe('/');
    expect(byTestId('notification-bell-panel')).not.toBeNull();
  });

  it('carga las anteriores al final de la lista', async () => {
    await openPanel(
      Array.from({ length: NOTIFICATIONS_PAGE_SIZE }, (_, index) => notification(100 - index)),
    );

    await click(byTestId('notification-bell-load-more')!.querySelector('button')!);
    const older = http.expectOne((request) => request.params.has('beforeId'));
    expect(older.request.params.get('beforeId')).toBe(String(101 - NOTIFICATIONS_PAGE_SIZE));
    older.flush([notification(3)]);
    await settle();

    expect(links()).toHaveLength(NOTIFICATIONS_PAGE_SIZE + 1);
    expect(byTestId('notification-bell-load-more')).toBeNull();
  });

  it.each([
    ['/formacion/cuadernillo', 'dirigente'],
    ['/formacion/asesorias', 'asesor'],
  ])('abre notificaciones LEVEL_GRANTED y navega a %s (%s)', async (link) => {
    await openPanel([notification(20, { type: 'LEVEL_GRANTED', link })]);

    await click(links()[0]!);

    http.expectOne({ method: 'POST', url: `${LIST_URL}/20/read` }).flush(null);
    await settle();
    http.expectOne(COUNT_URL).flush({ unreadCount: 1 });
    expect(TestBed.inject(Router).url).toBe(link);
  });
});
