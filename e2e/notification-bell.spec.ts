/**
 * Bandeja de notificaciones en pantallas bajas (móvil en horizontal).
 *
 * A diferencia de los demás E2E, simula la API: solo comprueba el alto real de la bandeja, que
 * jsdom no calcula. No necesita backend.
 *
 * Ejecutar: npx playwright test e2e/notification-bell.spec.ts --project=chromium
 */
import { type Page, expect, test } from '@playwright/test';

const PAGE_SIZE = 20;

const NOTIFICATIONS = Array.from({ length: PAGE_SIZE }, (_, index) => ({
  id: PAGE_SIZE - index,
  type: 'ADVISORY_REQUESTED',
  text: `Notificación de prueba ${index + 1}`,
  link: '/formacion/asesorias',
  createdAt: '2026-12-20T14:00:00Z',
  isRead: true,
}));

async function openBell(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
    sessionStorage.setItem(
      'dsc.auth.session',
      JSON.stringify({ token: 'prueba', expiresAt, persist: false }),
    );
  });
  await page.route('**/api/v1/**', (route) => route.fulfill({ json: [] }));
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({
      json: { id: 1, personId: 1, username: 'prueba', email: 'prueba@example.test', roles: [] },
    }),
  );
  await page.route('**/api/v1/me/notifications?*', (route) =>
    route.fulfill({ json: NOTIFICATIONS }),
  );
  await page.route('**/api/v1/me/notifications/unread-count', (route) =>
    route.fulfill({ json: { unreadCount: 0 } }),
  );
  await page.goto('/calendario');
  await page.getByTestId('notification-bell-trigger').click();
  await expect(page.getByTestId('notification-bell-item')).toHaveCount(PAGE_SIZE);
}

test.describe('Bandeja de notificaciones', () => {
  for (const viewport of [
    { width: 600, height: 360 },
    { width: 800, height: 360 },
    { width: 412, height: 839 },
    { width: 1280, height: 800 },
  ]) {
    test(`cabe con «Ver anteriores» a ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openBell(page);

      await expect(page.getByTestId('notification-bell-panel')).toBeInViewport({ ratio: 1 });
      const loadMore = page.getByTestId('notification-bell-load-more');
      await loadMore.scrollIntoViewIfNeeded();
      await expect(loadMore).toBeInViewport({ ratio: 1 });
    });
  }
});
