import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationBell, type NotificationBellItem } from './notification-bell';

const UNREAD: NotificationBellItem = {
  id: 10,
  type: 'ADVISORY_REQUESTED',
  text: 'Ana Rojas solicitó tu acompañamiento como Asesor Personal de Formación.',
  link: '/formacion/asesorias',
  createdAt: '2026-12-20T14:00:00Z',
  isRead: false,
};

const READ: NotificationBellItem = {
  id: 11,
  type: 'SUBMISSION_MADE',
  text: 'Se registró el primer envío del cuadernillo.',
  link: '/formacion/revisiones/5',
  createdAt: '2026-12-19T10:30:00Z',
  isRead: true,
};

function setup(inputs: {
  notifications?: readonly NotificationBellItem[];
  unreadCount?: number;
  loading?: boolean;
} = {}) {
  const fixture: ComponentFixture<NotificationBell> = TestBed.createComponent(NotificationBell);
  fixture.componentRef.setInput('notifications', inputs.notifications ?? []);
  fixture.componentRef.setInput('unreadCount', inputs.unreadCount ?? 0);
  if (inputs.loading !== undefined) {
    fixture.componentRef.setInput('loading', inputs.loading);
  }
  const markedRead: number[] = [];
  const opened: NotificationBellItem[] = [];
  const panelChanges: boolean[] = [];
  fixture.componentInstance.markRead.subscribe((id) => markedRead.push(id));
  fixture.componentInstance.open.subscribe((item) => opened.push(item));
  fixture.componentInstance.panelOpenChange.subscribe((isOpen) => panelChanges.push(isOpen));
  fixture.detectChanges();
  return {
    fixture,
    root: fixture.nativeElement as HTMLElement,
    markedRead,
    opened,
    panelChanges,
  };
}

function trigger(root: HTMLElement): HTMLButtonElement {
  return root.querySelector<HTMLButtonElement>('[data-testid="notification-bell-trigger"]')!;
}

function panel(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-testid="notification-bell-panel"]');
}

function countBadge(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-testid="notification-bell-count"]');
}

describe('NotificationBell', () => {
  it('oculta el contador en 0 e incluye la cantidad en aria-label', () => {
    const { root } = setup({ unreadCount: 0 });

    expect(countBadge(root)).toBeNull();
    expect(trigger(root).getAttribute('aria-label')).toContain('0');
  });

  it('muestra el contador cuando hay no leídas y refleja la cantidad exacta en aria-label', () => {
    const { root, fixture } = setup({ unreadCount: 4 });

    expect(countBadge(root)?.textContent?.trim()).toBe('4');
    expect(trigger(root).getAttribute('aria-label')).toContain('4');

    fixture.componentRef.setInput('unreadCount', 120);
    fixture.detectChanges();

    expect(countBadge(root)?.textContent?.trim()).toBe('99+');
    expect(trigger(root).getAttribute('aria-label')).toContain('120');
  });

  it('abre y cierra el panel con el botón y con Escape devolviendo el foco', () => {
    const { fixture, root, panelChanges } = setup({
      notifications: [UNREAD],
      unreadCount: 1,
    });
    document.body.appendChild(root);

    expect(panel(root)).toBeNull();
    expect(trigger(root).getAttribute('aria-expanded')).toBe('false');

    trigger(root).click();
    fixture.detectChanges();

    expect(panel(root)).not.toBeNull();
    expect(trigger(root).getAttribute('aria-expanded')).toBe('true');
    expect(panelChanges).toEqual([true]);

    panel(root)!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(panel(root)).toBeNull();
    expect(trigger(root).getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger(root));
    expect(panelChanges).toEqual([true, false]);

    root.remove();
  });

  it('lista las notificaciones con su enlace y emite open al abrir un elemento', () => {
    const { fixture, root, opened } = setup({
      notifications: [UNREAD, READ],
      unreadCount: 1,
    });

    trigger(root).click();
    fixture.detectChanges();

    const items = root.querySelectorAll<HTMLElement>('[data-testid="notification-bell-item"]');
    expect(items).toHaveLength(2);
    expect(items[0]!.getAttribute('data-read')).toBe('false');
    expect(items[1]!.getAttribute('data-read')).toBe('true');

    const link = items[0]!.querySelector<HTMLAnchorElement>('[data-testid="notification-bell-link"]')!;
    expect(link.getAttribute('href')).toBe(UNREAD.link);
    expect(link.textContent).toContain(UNREAD.text);

    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    fixture.detectChanges();

    expect(click.defaultPrevented).toBe(true);
    expect(opened).toEqual([UNREAD]);
    expect(panel(root)).toBeNull();
  });

  it('permite marcar como leída una notificación no leída sin emitir open', () => {
    const { fixture, root, markedRead, opened } = setup({
      notifications: [UNREAD, READ],
      unreadCount: 1,
    });

    trigger(root).click();
    fixture.detectChanges();

    const items = root.querySelectorAll<HTMLElement>('[data-testid="notification-bell-item"]');
    const unreadBtn = items[0]!.querySelector<HTMLButtonElement>('[data-testid="notification-bell-mark-read"]');
    const readBtn = items[1]!.querySelector<HTMLButtonElement>('[data-testid="notification-bell-mark-read"]');

    expect(unreadBtn).not.toBeNull();
    expect(readBtn).toBeNull();

    unreadBtn!.click();
    fixture.detectChanges();

    expect(markedRead).toEqual([UNREAD.id]);
    expect(opened).toEqual([]);
  });

  it('muestra estado vacío sin notificaciones y esqueleto mientras carga', () => {
    const { fixture, root } = setup({ notifications: [], unreadCount: 0, loading: false });

    trigger(root).click();
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="empty-state"]')).not.toBeNull();

    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="skeleton"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="empty-state"]')).toBeNull();
  });

  it('ofrece cargar anteriores solo si las hay y mantiene la bandeja abierta', () => {
    const { fixture, root } = setup({ notifications: [UNREAD] });
    let requests = 0;
    fixture.componentInstance.loadMore.subscribe(() => requests++);
    const loadMore = () =>
      root.querySelector<HTMLButtonElement>('[data-testid="notification-bell-load-more"] button');
    trigger(root).click();
    fixture.detectChanges();
    expect(loadMore()).toBeNull();

    fixture.componentRef.setInput('hasMore', true);
    fixture.detectChanges();
    loadMore()!.click();
    expect(requests).toBe(1);
    expect(panel(root)).not.toBeNull();

    fixture.componentRef.setInput('loadingMore', true);
    fixture.detectChanges();
    expect(loadMore()!.disabled).toBe(true);
  });

  it('si la carga falla no dice que está vacía y permite reintentar', () => {
    const { fixture, root } = setup();
    let retries = 0;
    fixture.componentInstance.retry.subscribe(() => retries++);
    fixture.componentRef.setInput('loadFailed', true);
    trigger(root).click();
    fixture.detectChanges();

    expect(root.querySelector('[data-testid="empty-state"]')).toBeNull();
    expect(root.querySelector('[data-testid="notification-bell-error"]')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('[data-testid="notification-bell-retry"] button')!.click();
    expect(retries).toBe(1);
  });
});
