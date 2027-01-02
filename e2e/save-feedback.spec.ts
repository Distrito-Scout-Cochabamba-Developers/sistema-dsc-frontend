/**
 * Resultado de guardar visible sin desplazarse, en móvil y escritorio.
 *
 * Simula la API: solo comprueba posiciones reales en pantalla, que jsdom no calcula. No necesita
 * backend.
 *
 * Ejecutar: npx playwright test e2e/save-feedback.spec.ts --project=chromium
 */
import { type Page, expect, test } from '@playwright/test';

const LINE = { id: 1, code: 'GI', name: 'Gestión institucional', description: null };
const LINES = [
  LINE,
  { id: 2, code: 'PJ', name: 'Programa de jóvenes', description: null },
  { id: 3, code: 'AE', name: 'Adultos en el escultismo', description: null },
];
const MODULES = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1,
  name: `Módulo de prueba ${index + 1}`,
  description: 'Descripción del módulo',
  trainingLines: [LINE],
}));
const REQUIREMENTS = {
  trainingLevelCode: 'NIVEL_GRUPO',
  modules: {
    totalModulesCount: 12,
    minMandatoryModulesCount: 2,
    mandatoryModules: MODULES.slice(0, 3),
    eligibleInLineCount: 3,
    isMinimumReachable: true,
  },
};
const UNREACHABLE_REQUIREMENTS = {
  ...REQUIREMENTS,
  modules: { ...REQUIREMENTS.modules, eligibleInLineCount: 1, isMinimumReachable: false },
};
const UNREACHABLE_LEVEL = {
  code: 'NIVEL_GRUPO',
  name: 'Nivel Grupo',
  trainingLineCode: 'GI',
  minMandatoryModulesCount: 2,
  eligibleInLineCount: 1,
};

interface SaveResponse {
  readonly status?: number;
  readonly json: unknown;
}

async function signIn(page: Page): Promise<void> {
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
      json: {
        id: 1,
        personId: 1,
        username: 'prueba',
        email: 'prueba@example.test',
        roles: ['DISTRICT_SECRETARY'],
      },
    }),
  );
  await page.route('**/api/v1/me/notifications/unread-count', (route) =>
    route.fulfill({ json: { unreadCount: 0 } }),
  );
}

async function saveLastModule(page: Page, save: SaveResponse): Promise<void> {
  await signIn(page);
  await page.route('**/api/v1/admin/modules', (route) => route.fulfill({ json: MODULES }));
  await page.route('**/api/v1/admin/training-lines', (route) => route.fulfill({ json: LINES }));
  await page.route('**/api/v1/admin/modules/30', (route) => route.fulfill(save));
  await page.goto('/admin/modulos');
  await page.getByTestId('edit-module').last().click();
  await page.getByTestId('module-form').locator('button[type="submit"]').click();
}

async function saveRequirements(page: Page, save: SaveResponse): Promise<void> {
  await signIn(page);
  await page.route('**/api/v1/training-levels', (route) =>
    route.fulfill({
      json: [{ code: 'NIVEL_GRUPO', name: 'Nivel Grupo', trainingLineCode: 'GI', isActive: true }],
    }),
  );
  await page.route('**/api/v1/training-modules', (route) => route.fulfill({ json: MODULES }));
  await page.route('**/api/v1/training-levels/NIVEL_GRUPO/requirements', (route) =>
    route.fulfill({ json: REQUIREMENTS }),
  );
  await page.route('**/api/v1/admin/training-levels/NIVEL_GRUPO/requirements', (route) =>
    route.fulfill(save),
  );
  await page.goto('/admin/requisitos-formacion');
  await page.locator('button[type="submit"]').click();
}

/** El aviso queda dentro de la ventana y en la región que anuncia el lector de pantalla. */
async function expectToast(page: Page, kind: string): Promise<void> {
  const toast = page.getByRole(kind === 'error' ? 'alert' : 'status').getByTestId('toast');
  await expect(toast).toHaveAttribute('data-kind', kind);
  await expect(toast).toBeInViewport({ ratio: 1 });
}

for (const viewport of [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
]) {
  test.describe(`Resultado de guardar a ${viewport.width} px`, () => {
    test.use({ viewport });

    test('requisitos guardados', async ({ page }) => {
      await saveRequirements(page, { json: REQUIREMENTS });
      await expectToast(page, 'success');
    });

    test('requisitos con mínimo inalcanzable', async ({ page }) => {
      await saveRequirements(page, { json: UNREACHABLE_REQUIREMENTS });
      await expectToast(page, 'info');
      await expect(page.getByTestId('unreachable-minimum-warning')).toBeVisible();
    });

    test('requisitos rechazados', async ({ page }) => {
      await saveRequirements(page, {
        status: 409,
        json: { detail: 'Otra persona cambió los requisitos.' },
      });
      await expectToast(page, 'error');
    });

    test('líneas de un módulo que dejan un nivel sin alcanzar su mínimo', async ({ page }) => {
      await saveLastModule(page, {
        json: { ...MODULES[29], unreachableLevels: [UNREACHABLE_LEVEL] },
      });

      await expect(page.getByTestId('edit-module')).toHaveCount(MODULES.length);
      await expect(page.getByTestId('unreachable-level')).toBeInViewport({ ratio: 1 });
    });

    test('módulo rechazado', async ({ page }) => {
      await saveLastModule(page, { status: 409, json: { detail: 'El módulo ya existe.' } });

      await expect(page.getByRole('dialog').getByRole('alert')).toBeInViewport({ ratio: 1 });
    });
  });
}
