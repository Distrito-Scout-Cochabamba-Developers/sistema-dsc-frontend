import { expect, test, type Page } from '@playwright/test';

/** Hoja impresa de una ficha: la oculta y la recompone solo CSS, así que se comprueba en el navegador. */

const FICHA = '/especialidades/lobatos/natacion';

async function open(page: Page, url: string): Promise<void> {
  await page.route('**/api/**', (route) => route.fulfill({ status: 401, body: '' }));
  await page.goto(url);
}

test('con marcas puestas, la hoja sale limpia y las marcas siguen después', async ({ page }) => {
  await open(page, FICHA);
  const marks = page.getByTestId('requirement-mark');
  await marks.nth(0).check();
  await marks.nth(4).check();

  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('requirement-print-box').filter({ visible: true })).toHaveCount(9);
  await expect(page.getByTestId('requirement-text').filter({ visible: true })).toHaveCount(9);
  const [marked, unmarked] = [0, 1].map((i) => page.getByTestId('requirement').nth(i));
  const background = (el: Element) => getComputedStyle(el).backgroundColor;
  expect(await marked!.evaluate(background)).toBe(await unmarked!.evaluate(background));
  await expect(page.getByTestId('print-qr')).toBeVisible();
  await expect(page.getByTestId('print-address')).toBeVisible();
  await expect(page.getByTestId('specialty-badge').first()).toBeVisible();
  for (const hidden of [
    page.locator('header').first(),
    page.locator('footer'),
    page.locator('button, input, nav, app-related-specialties'),
    page.getByTestId('back-link'),
    page.getByTestId('progress-count'),
    page.getByTestId('progress-privacy'),
    page.getByTestId('leader-invitation'),
  ]) {
    await expect(hidden.filter({ visible: true })).toHaveCount(0);
  }

  await page.emulateMedia({ media: 'screen' });
  await expect(page.getByTestId('print-qr')).toBeHidden();
  await expect(marks.nth(0)).toBeChecked();
  await expect(marks.nth(4)).toBeChecked();
  await expect(page.getByTestId('requirement-mark').and(page.locator(':checked'))).toHaveCount(2);
});

test('en papel más angosto que un teléfono apaisado tampoco salen los botones', async ({
  page,
}) => {
  await page.setViewportSize({ width: 559, height: 794 });
  await open(page, FICHA);
  await expect(page.getByTestId('print-qr')).toBeAttached();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('print-qr')).toBeVisible();
  await expect(page.locator('button').filter({ visible: true })).toHaveCount(0);
});

test('las demás páginas conservan su encabezado y pie al imprimir', async ({ page }) => {
  await open(page, FICHA);
  await page.getByTestId('back-link').click();
  await expect(page.getByTestId('specialty-card').first()).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('header').first()).toBeVisible();
  await expect(page.locator('footer')).toBeVisible();
});
