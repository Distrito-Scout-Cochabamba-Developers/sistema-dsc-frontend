/**
 * E2E real del ciclo de vida completo de una programación de módulo:
 * programar con disertante interno y externo, editar antes del fin, comprobar
 * bloqueo en programaciones finalizadas, cancelar con confirmación explícita
 * y verificar el estado Cancelado coherente entre gestión y calendario.
 *
 * Prerrequisitos:
 * - Backend en :5090 con Postgres, un módulo existente en el catálogo y al menos un dirigente
 *   activo con rol distinto de ROVER para seleccionar como disertante interno.
 * - Cuenta autorizada (`ADMIN`, `DISTRICT_SECRETARY` o `ADULT_RESOURCES_COORDINATOR`):
 *     $env:E2E_ADMIN_IDENTIFIER = "<usuario o correo>"
 *     $env:E2E_ADMIN_PASSWORD = "<contraseña-local>"
 * - Para la prueba explícita de bloqueo post-fin, debe existir al menos una programación en estado
 *   `Finalizado` en la base local (de lo contrario ese test hace `test.skip` explícito).
 *
 * Ejecutar: npx playwright test e2e/session-lifecycle.spec.ts --project=chromium
 */
import { expect, test, type Page } from '@playwright/test';

const env =
  (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const IDENTIFIER = env['E2E_ADMIN_IDENTIFIER'];
const PASSWORD = env['E2E_ADMIN_PASSWORD'];

function futureIsoDate(offsetDays: number): string {
  const date = new Date(Date.now() + offsetDays * 86_400_000);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function signInAdmin(page: Page): Promise<void> {
  await page.goto('/auth/login?returnUrl=%2Fadmin%2Fmodulos');
  await page.getByLabel('Usuario o correo').fill(IDENTIFIER!);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD!);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Módulos de formación', level: 1 })).toBeVisible();
}

test.describe('Ciclo de vida de programaciones de módulos', () => {
  test('requiere autenticación para acceder a /admin/modulos', async ({ page }) => {
    await page.goto('/admin/modulos');
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('programa con disertante interno y externo, edita antes del fin y cancela con reflejo Cancelado', async ({
    page,
  }) => {
    test.skip(
      !IDENTIFIER || !PASSWORD,
      'Define E2E_ADMIN_IDENTIFIER y E2E_ADMIN_PASSWORD para ejecutar el flujo completo contra :5090.',
    );

    const primaryDate = futureIsoDate(10);
    const editedDate = futureIsoDate(12);
    const externalSpeaker = `Dra. Elena E2E ${Date.now().toString().slice(-4)}`;

    await signInAdmin(page);

    await test.step('programa una sesión con disertante interno y segundo bloque con disertante externo', async () => {
      await page.getByRole('button', { name: 'Programar módulo' }).first().click();

      const modal = page.getByRole('dialog').filter({ hasText: 'Programar módulo' });
      await expect(modal).toBeVisible();

      await modal.locator('#session-date').fill(primaryDate);
      await modal.locator('#session-start').fill('08:30');
      await modal.locator('#session-end').selectOption('12:30');

      await modal.locator('#session-instructor-internal-search').fill('a');
      await modal
        .getByRole('listbox', { name: 'Sugerencias de disertantes internos' })
        .getByRole('option')
        .first()
        .click();

      await modal.getByTestId('add-session-block').getByRole('button').click();
      await modal.locator('#extra-block-0-date').fill(primaryDate);
      await modal.locator('#extra-block-0-start').fill('14:00');
      await modal.locator('#extra-block-0-end').selectOption('18:00');
      await modal
        .locator('#extra-block-0-instructor-external-name')
        .first()
        .or(modal.getByRole('radio', { name: /Externo/i }).nth(1))
        .waitFor({ state: 'attached' });
      await modal.getByRole('radio', { name: /Externo/i }).nth(1).click();
      await modal.locator('#extra-block-0-instructor-external-name').fill(externalSpeaker);
      await modal.locator('#extra-block-0-instructor-external-phone').fill('70712345');

      await modal.getByRole('button', { name: 'Publicar en el calendario' }).click();
      await expect(modal).toBeHidden();
    });

    const sessionCard = page
      .locator('section[aria-label="Programaciones registradas"] article article')
      .filter({ hasText: externalSpeaker })
      .first();

    await test.step('edita la programación antes de su finalización', async () => {
      await expect(sessionCard).toBeVisible();
      await sessionCard.getByRole('button', { name: 'Editar programación' }).click();

      const modal = page.getByRole('dialog').filter({ hasText: 'Editar programación' });
      await expect(modal).toBeVisible();
      await modal.locator('#session-date').fill(editedDate);
      await modal.locator('#session-facility').selectOption({ index: 1 });
      await modal.locator('#session-custom-location').fill('Salón E2E Actualizado');
      await modal.getByRole('button', { name: 'Guardar cambios' }).click();
      await expect(modal).toBeHidden();

      await expect(sessionCard).toContainText(editedDate);
      await expect(sessionCard).toContainText('Salón E2E Actualizado');
    });

    await test.step('cancela la programación con confirmación explícita y bloquea futuras ediciones', async () => {
      await sessionCard.getByRole('button', { name: 'Cancelar programación' }).click();

      const confirmDialog = page.getByRole('dialog').filter({ hasText: 'Cancelar programación' });
      await expect(confirmDialog).toBeVisible();
      await confirmDialog
        .locator('#cancel-session-reason')
        .fill('Reprogramación verificada por E2E');
      await confirmDialog.getByRole('button', { name: 'Confirmar cancelación' }).click();
      await expect(confirmDialog).toBeHidden();

      await expect(sessionCard).toContainText('Cancelado');
      await expect(sessionCard.getByRole('button', { name: 'Edición bloqueada' })).toBeDisabled();
    });

    await test.step('el calendario refleja Cancelado de forma coherente entre mes y lista sin permitir inscripción', async () => {
      await page.goto('/calendario');
      await expect(
        page.getByRole('heading', { name: 'Calendario de módulos', level: 1 }),
      ).toBeVisible();

      const calendarCard = page
        .getByRole('main')
        .getByRole('listitem')
        .filter({ hasText: externalSpeaker })
        .first();
      await expect(calendarCard).toBeVisible();
      await expect(calendarCard).toContainText('Cancelado');
      await expect(calendarCard.getByRole('button', { name: 'Inscribirme' })).toHaveCount(0);
    });
  });

  test('mantiene la edición bloqueada en programaciones finalizadas', async ({ page }) => {
    test.skip(
      !IDENTIFIER || !PASSWORD,
      'Define E2E_ADMIN_IDENTIFIER y E2E_ADMIN_PASSWORD para ejecutar contra :5090.',
    );

    await signInAdmin(page);

    const finishedCards = page
      .locator('section[aria-label="Programaciones registradas"] article article')
      .filter({ hasText: 'Finalizado' });
    const hasFinishedSession = (await finishedCards.count()) > 0;
    test.skip(
      !hasFinishedSession,
      'No hay programaciones en estado Finalizado sembradas en el entorno live.',
    );

    const card = finishedCards.first();
    await expect(card.getByRole('button', { name: 'Edición bloqueada' })).toBeDisabled();
    await expect(card.getByRole('button', { name: 'Editar programación' })).toHaveCount(0);
    await expect(card.getByRole('button', { name: 'Cancelar programación' })).toHaveCount(0);
  });
});
