import { expect, test } from '@playwright/test';

/** El sorteo y la costura dependen de animaciones y diálogos nativos: solo existen en el navegador. */

test.beforeEach(({ page }) =>
  page.route('**/api/**', (route) => route.fulfill({ status: 401, body: '' })),
);

test('el sorteo se detiene en una insignia y abre su ficha', async ({ page }) => {
  await page.goto('/especialidades/lobatos');
  await page.getByTestId('surprise-me').getByRole('button').click();
  await expect(page.getByTestId('surprise-draw')).toBeVisible();

  await expect(page).toHaveURL(/\/especialidades\/lobatos\/.+/);
  await expect(page.getByTestId('requirement').first()).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('«Ver ya» salta el sorteo y abre la ficha elegida de inmediato', async ({ page }) => {
  await page.goto('/especialidades/lobatos');
  await page.getByTestId('surprise-me').getByRole('button').click();
  await expect(page.getByTestId('surprise-draw')).toBeVisible();
  await page.getByTestId('surprise-skip').getByRole('button').click();

  await expect(page).toHaveURL(/\/especialidades\/lobatos\/.+/, { timeout: 1500 });
  await expect(page.getByTestId('requirement').first()).toBeVisible({ timeout: 1500 });
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('cancelar el sorteo deja en la galería', async ({ page }) => {
  await page.goto('/especialidades/lobatos');
  await page.getByTestId('surprise-me').getByRole('button').click();
  await expect(page.getByTestId('surprise-draw')).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByTestId('surprise-draw')).toHaveCount(0);
  await page.waitForTimeout(3200);
  await expect(page).toHaveURL(/\/especialidades\/lobatos$/);
});

test('con movimiento reducido abre la ficha sin sorteo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/especialidades/exploradores');
  await page.getByTestId('surprise-me').getByRole('button').click();

  await expect(page.getByTestId('requirement').first()).toBeVisible({ timeout: 1500 });
});

test('cada requisito marcado cose una puntada y al desmarcarlo se suelta', async ({ page }) => {
  await page.goto('/especialidades/exploradores/actor');
  const marks = page.getByTestId('requirement-mark');
  const sewn = page.locator('[data-testid="stitch"][data-sewn="true"]');
  await marks.nth(0).check();
  await marks.nth(2).check();
  await expect(sewn).toHaveCount(2);
  await expect(page.getByTestId('stitch')).toHaveCount(await marks.count());

  await marks.nth(0).uncheck();
  await expect(sewn).toHaveCount(1);
});
