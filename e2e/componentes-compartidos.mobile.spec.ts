/**
 * Componentes compartidos a 360 px, sobre las páginas del design system (solo en desarrollo): mide
 * lo que jsdom no calcula (cajas, colores y foco real). No necesita backend.
 *
 * Ejecutar: pnpm exec playwright test componentes-compartidos --project=mobile-chromium
 */
import { expect, test, type Locator, type Page } from '@playwright/test';

import { expectNoHorizontalOverflow } from './support';

const TOUCH_TARGET_PX = 44;
const MIN_CONTRAST = 4.5;
const TOAST_DURATION_MS = 5_000;

test.use({ viewport: { width: 360, height: 740 } });

/** Contraste WCAG entre el texto (o su `::before`) y el fondo de la fila u opción que lo contiene. */
async function contrast(text: Locator, background: Locator, pseudo?: string): Promise<number> {
  const color = await text.evaluate((el, part) => getComputedStyle(el, part).color, pseudo);
  const fill = await background.evaluate((el) => getComputedStyle(el).backgroundColor);
  const luminance = (value: string): number => {
    const [r, g, b] = value.match(/[\d.]+/g)!.slice(0, 3).map((channel) => {
      const ratio = Number(channel) / 255;
      return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [dark, light] = [luminance(color), luminance(fill)].sort((a, b) => a - b);
  return (light! + 0.05) / (dark! + 0.05);
}

async function heights(buttons: Locator): Promise<number[]> {
  return buttons.evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().height));
}

async function showToast(page: Page): Promise<Locator> {
  await page.goto('/design-system/notificaciones');
  await page.locator('main app-button button').first().click();
  const toast = page.getByTestId('toast');
  await expect(toast).toHaveCount(1);
  return toast;
}

test('los botones por defecto se pueden tocar en móvil y miden 40 px en escritorio', async ({ page }) => {
  await page.goto('/design-system/notificaciones');
  const buttons = page.locator('main app-button button');
  await expect(buttons.first()).toBeVisible();

  expect(Math.min(...(await heights(buttons)))).toBeGreaterThanOrEqual(TOUCH_TARGET_PX);
  await expectNoHorizontalOverflow(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => heights(buttons.first())).toEqual([40]);
});

test('el botón del calendario se puede tocar en móvil y mide 40 px en escritorio, dentro del campo', async ({ page }) => {
  await page.goto('/design-system/formularios');
  const picker = page.locator('app-date-picker').first();
  const button = picker.getByRole('button');
  await expect(button).toBeVisible();

  const box = (await button.boundingBox())!;
  const field = (await picker.getByRole('textbox').boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(TOUCH_TARGET_PX);
  expect(box.y).toBeGreaterThanOrEqual(field.y);
  expect(box.y + box.height).toBeLessThanOrEqual(field.y + field.height);
  expect(box.x + box.width).toBeLessThanOrEqual(field.x + field.width);
  await expectNoHorizontalOverflow(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => heights(button)).toEqual([40]);
});

test('la búsqueda de personas vuelve a abrirse al tocar el campo que conserva el foco', async ({ page }) => {
  await page.goto('/design-system/formularios');
  const field = page.locator('#demo-advisor-search');
  const options = page.locator('#demo-advisor-search-listbox').getByRole('option');
  await field.tap();
  await options.first().tap();
  await expect(options).toHaveCount(0);
  await expect(field).toBeFocused();

  await field.tap();

  await expect(options.first()).toBeVisible();
});

test('un aviso con una palabra larga cabe en pantalla con su botón de cerrar', async ({ page }) => {
  const toast = await showToast(page);
  await toast.getByTestId('toast-message').evaluate((el) => (el.textContent = 'palabra'.repeat(20)));

  const close = (await toast.getByTestId('toast-close').getByRole('button').boundingBox())!;
  const box = (await toast.boundingBox())!;
  expect(close.x + close.width).toBeLessThanOrEqual(box.x + box.width);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  expect(close.width).toBeGreaterThanOrEqual(TOUCH_TARGET_PX);
});

test('un aviso no se cierra solo con el puntero o el foco encima, y al cerrarlo el foco vuelve', async ({ page }) => {
  const toast = await showToast(page);
  const trigger = page.locator('main app-button button').first();
  const close = toast.getByTestId('toast-close').getByRole('button');

  await toast.hover();
  await page.waitForTimeout(TOAST_DURATION_MS + 500);
  await expect(toast).toBeVisible();

  await close.focus();
  await page.mouse.move(5, 5);
  await page.waitForTimeout(TOAST_DURATION_MS + 500);
  await expect(toast).toBeVisible();

  await page.keyboard.press('Enter');
  await expect(toast).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(toast).toBeVisible();
  await toast.hover();
  await page.mouse.move(5, 5);
  await expect(toast).toHaveCount(0, { timeout: TOAST_DURATION_MS + 1_000 });
});

test('un diálogo conserva el foco cuando el control enfocado se deshabilita', async ({ page }) => {
  await page.goto('/design-system/superposiciones');
  await page.locator('main app-card app-button button').first().click();
  const dialog = page.getByRole('dialog');
  const action = dialog.locator('footer button').last();
  await action.focus();

  await action.evaluate((el: HTMLButtonElement) => (el.disabled = true));
  await expect(dialog).toBeFocused();

  await action.evaluate((el: HTMLButtonElement) => (el.disabled = false));
  await expect(action).toBeFocused();
});

test('el texto secundario se lee sobre la opción activa y la fila seleccionada', async ({ page }) => {
  await page.goto('/design-system/formularios');
  await page.locator('#demo-person-search').fill('654');
  const option = page.locator('#demo-person-search-listbox').getByRole('option').first();
  await expect(option).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(option).toHaveAttribute('aria-selected', 'true');
  expect(await contrast(option.getByTestId('person-search-ci'), option)).toBeGreaterThanOrEqual(MIN_CONTRAST);

  await page.goto('/design-system/ui-elements');
  const row = page.getByTestId('data-table-example').getByTestId('data-table-row').first();
  await row.getByRole('checkbox').check();
  const label = row.locator('td[data-label]').first();
  expect(await contrast(label, row, '::before')).toBeGreaterThanOrEqual(MIN_CONTRAST);
});
