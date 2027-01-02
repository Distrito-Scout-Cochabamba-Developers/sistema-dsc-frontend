/**
 * E2E móvil (perfil `mobile-chromium`, Pixel 7) de la historia 3.4: corrección de la lista de asistencia.
 * Real: navegador + frontend + backend + Postgres, sin mocks.
 *
 * Prerrequisitos: backend en :5090 con la demo cargada en una base local desechable (`npm run db:demo`
 * en `sistema-dsc-backend` BORRA la base configurada) y la contraseña común de sus cuentas:
 *   $env:E2E_DEMO_PASSWORD = "<contraseña-local>"
 * Se puede repetir: la segunda corrección deja la asistencia como estaba.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';

import { DEMO_PASSWORD, expectNoHorizontalOverflow, signIn } from './support';

const SESSIONS_PATH = '/formacion/asistencia';
const ABSENT = '[data-testid="attendance-checklist-status"][data-present="false"]';

/** Abre la lista anotada más antigua con un solo ausente: su programación ya terminó y evalúa el módulo. */
async function openListWithOneAbsent(page: Page): Promise<string> {
  const recorded = page.locator('[data-testid="attendance-session"][data-status="recorded"]');
  await expect(recorded.first()).toBeVisible();
  const paths = await recorded.evaluateAll((links) =>
    links.map((link) => link.getAttribute('href')!),
  );
  for (const path of paths.reverse()) {
    await page.locator(`a[href="${path}"]`).click();
    await expect(page.getByTestId('attendance-checklist-item').first()).toBeVisible();
    if ((await page.locator(ABSENT).count()) === 1) {
      return path;
    }
    await page.getByTestId('attendance-list-back').click();
  }
  throw new Error('Ninguna lista anotada tiene un solo ausente: vuelve a cargar la demo.');
}

/** Cambia la asistencia de un inscrito y confirma con un motivo. */
async function correct(page: Page, enrollmentId: string, reason: string): Promise<void> {
  await page.getByTestId('attendance-list-correct').getByRole('button').click();
  const row = page.locator(`[data-attendee-id="${enrollmentId}"]`);
  await row.locator('label').tap();
  await page.getByTestId('attendance-list-correction-save').getByRole('button').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill(reason);
  await expectNoHorizontalOverflow(page);
  await page.getByTestId('reason-dialog-confirm').getByRole('button').click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('toast').last()).toHaveAttribute('data-kind', 'success');
}

/** Valor de una corrección, sin el prefijo para lector de pantalla. */
async function valueOf(value: Locator): Promise<string> {
  return (await value.innerText()).split(':').pop()!.trim();
}

async function moduleStatuses(page: Page, status: string): Promise<number> {
  await page.reload();
  await expect(page.getByTestId('modules-table')).toBeVisible();
  return page.getByTestId('modules-table').locator(`[data-status="${status}"]`).count();
}

test.describe('Corrección de la lista de asistencia en móvil', () => {
  test.skip(!DEMO_PASSWORD, 'Define E2E_DEMO_PASSWORD.');

  test('corregir una ausencia aprueba el módulo y cada corrección queda en el historial', async ({
    page,
    browser,
  }) => {
    const leaderContext = await browser.newContext();
    const leaderPage = await leaderContext.newPage();
    await signIn(leaderPage, 'demo.dirigente', DEMO_PASSWORD!, '/formacion/historial');
    const approvedBefore = await moduleStatuses(leaderPage, 'APPROVED');
    await expect(leaderPage.getByTestId('retake-module-help').first()).toBeVisible();

    await signIn(page, 'maricel.rocha', DEMO_PASSWORD!, SESSIONS_PATH);
    await openListWithOneAbsent(page);
    const absentRow = page.getByTestId('attendance-checklist-item').filter({ has: page.locator(ABSENT) });
    const enrollmentId = (await absentRow.getAttribute('data-attendee-id'))!;
    const events = page.getByTestId('audit-timeline-item');
    const loaded = page.waitForResponse((response) => response.url().endsWith('/corrections'));
    await page.reload();
    const eventsBefore = ((await (await loaded).json()) as unknown[]).length;
    await expect(events).toHaveCount(eventsBefore);

    await test.step('la ausencia pasa a presente y el módulo queda aprobado', async () => {
      await correct(page, enrollmentId, 'Llegó tarde, e2e');
      await expect(page.locator(ABSENT)).toHaveCount(0);
      expect(await moduleStatuses(leaderPage, 'APPROVED')).toBe(approvedBefore + 1);
    });

    await test.step('la corrección inversa retira la aprobación', async () => {
      await correct(page, enrollmentId, 'Se restablece, e2e');
      await expect(page.locator(ABSENT)).toHaveCount(1);
      expect(await moduleStatuses(leaderPage, 'APPROVED')).toBe(approvedBefore);
      expect(await moduleStatuses(leaderPage, 'NOT_APPROVED')).toBeGreaterThan(0);
    });

    await test.step('el historial muestra ambas con autor, fecha, valores y motivo', async () => {
      await expect(events).toHaveCount(eventsBefore + 2);
      const changes: { before: string; after: string }[] = [];
      for (const reason of ['Llegó tarde, e2e', 'Se restablece, e2e']) {
        const event = events.filter({ hasText: reason }).first();
        await expect(event).toContainText('Maricel');
        await expect(event.getByTestId('audit-timeline-at')).toHaveAttribute('datetime', /^\d{4}-/);
        changes.push({
          before: await valueOf(event.getByTestId('audit-timeline-before')),
          after: await valueOf(event.getByTestId('audit-timeline-after')),
        });
      }
      const [first, second] = changes;
      expect(first!.before).not.toBe(first!.after);
      expect(second).toEqual({ before: first!.after, after: first!.before });
      await expectNoHorizontalOverflow(page);
    });
    await leaderContext.close();
  });

  for (const username of ['daniel.vargas', 'demo.disertante']) {
    test(`${username} ve la lista anotada sin poder corregirla`, async ({ page }) => {
      await signIn(page, username, DEMO_PASSWORD!, SESSIONS_PATH);
      await page.locator('[data-testid="attendance-session"][data-status="recorded"]').first().click();

      await expect(page.getByTestId('attendance-list-recorded-by')).toBeVisible();
      await expect(page.getByTestId('attendance-list-correct')).toHaveCount(0);
      await expect(page.getByRole('main').getByRole('checkbox')).toHaveCount(0);
    });
  }
});
