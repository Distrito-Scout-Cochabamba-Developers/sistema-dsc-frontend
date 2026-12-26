import { expect, test, type Page } from '@playwright/test';

/** Lo que se fija bajo el encabezado depende de su altura real, así que se comprueba en el navegador. */

test.use({ viewport: { width: 375, height: 667 } });

const USER = { id: 1, personId: 1, username: 'ana', email: 'ana@example.test', roles: [] };

async function mockApi(page: Page, signedIn: boolean): Promise<void> {
  await page.route('**/api/**', (route) =>
    signedIn && route.request().url().endsWith('/auth/me')
      ? route.fulfill({ json: USER })
      : route.fulfill({ status: signedIn ? 503 : 401, body: '' }),
  );
  if (!signedIn) return;
  await page.addInitScript(() => {
    const session = { token: 'x', expiresAt: '2999-01-01T00:00:00Z', persist: false };
    sessionStorage.setItem('dsc.auth.session', JSON.stringify(session));
  });
}

const headerBottom = (page: Page) =>
  page
    .locator('header')
    .first()
    .evaluate((header) => header.getBoundingClientRect().bottom);

for (const signedIn of [false, true]) {
  test.describe(signedIn ? 'con sesión' : 'sin sesión', () => {
    test('el resumen del progreso queda bajo el encabezado al bajar por la ficha', async ({
      page,
    }) => {
      await mockApi(page, signedIn);
      await page.goto('/especialidades/lobatos/natacion');
      await expect(page.getByTestId('profile-menu-trigger')).toHaveCount(signedIn ? 1 : 0);
      const mark = page.getByTestId('requirement-mark').nth(5);
      await mark.evaluate((element) => element.scrollIntoView({ block: 'start' }));

      const counter = (await page.getByTestId('progress-count').boundingBox())!;
      const top = await headerBottom(page);
      expect(counter.y).toBeGreaterThanOrEqual(top);
      expect(counter.y).toBeLessThan(top + 24);

      const summary = (await page.locator('app-progress-summary').boundingBox())!;
      expect((await mark.boundingBox())!.y).toBeGreaterThan(summary.y + summary.height);
    });

    test('al tocar el buscador, su etiqueta queda a la vista', async ({ page }) => {
      await mockApi(page, signedIn);
      await page.goto('/especialidades/lobatos');
      await expect(page.getByTestId('profile-menu-trigger')).toHaveCount(signedIn ? 1 : 0);
      await page.getByRole('searchbox').tap();

      const label = page.locator('app-specialty-search label');
      await expect(label).toBeInViewport();
      await expect
        .poll(async () => (await label.boundingBox())!.y - (await headerBottom(page)))
        .toBeGreaterThanOrEqual(0);
    });
  });
}
