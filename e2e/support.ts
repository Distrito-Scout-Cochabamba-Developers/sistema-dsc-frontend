import { expect, type Page } from '@playwright/test';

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
