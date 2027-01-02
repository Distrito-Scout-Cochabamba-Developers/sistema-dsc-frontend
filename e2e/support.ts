import { expect, type Locator, type Page } from '@playwright/test';

/** Variables de entorno de Node, sin depender de `@types/node` (no está en devDependencies). */
export const env: Readonly<Record<string, string | undefined>> =
  (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

/** Falla si la página genera scroll horizontal en el viewport actual. */
export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, 'la página no debe desbordar el ancho del viewport').toBeLessThanOrEqual(0);
}

/** Contraseña común de las cuentas de la demo (`DSC_SEED_PASSWORD`). */
export const DEMO_PASSWORD = env['E2E_DEMO_PASSWORD'];

/**
 * Inicia sesión y llega a la pantalla pedida.
 *
 * @param page - Página sin sesión.
 * @param identifier - Usuario o correo.
 * @param password - Contraseña.
 * @param path - Ruta interna de destino.
 */
export async function signIn(
  page: Page,
  identifier: string,
  password: string,
  path: string,
): Promise<void> {
  await page.goto(`/auth/login?returnUrl=${encodeURIComponent(path)}`);
  await page.locator('input[autocomplete="username"]').fill(identifier);
  await page.locator('input[autocomplete="current-password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(path);
}

const MIN_TOUCH_HEIGHT = 44;

/** Falla si no hay controles o si alguno no llega al alto táctil mínimo. */
export async function expectTouchable(controls: Locator): Promise<void> {
  const heights = await controls.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().height),
  );
  expect(heights.length, 'debe haber controles que medir').toBeGreaterThan(0);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(MIN_TOUCH_HEIGHT);
}
