/**
 * E2E móvil (perfil `mobile-chromium`, Pixel 7) de la historia 3.2: historial de grupo scout, rama y cargo.
 * Real: navegador + frontend + backend + Postgres, sin mocks.
 *
 * Prerrequisitos: backend en :5090 con la demo cargada en una base local desechable (`npm run db:demo`
 * en `sistema-dsc-backend` BORRA la base configurada) y la contraseña común de sus cuentas:
 *   $env:E2E_DEMO_PASSWORD = "<contraseña-local>"
 * No se puede repetir sin recargar la demo: `demo.nuevo` empieza sin historial.
 */
import { expect, test, type Page } from '@playwright/test';

import { DEMO_PASSWORD, expectNoHorizontalOverflow, expectTouchable, signIn } from './support';

async function fillRecord(page: Page, branchCode: string, start: string): Promise<void> {
  await page.locator('#branch-record-group').selectOption({ index: 1 });
  await page.locator('#branch-record-branch').selectOption(branchCode);
  await page.locator('#branch-record-position').selectOption({ index: 1 });
  await page.locator('#branch-record-start').fill(start);
  await page.locator('#branch-record-start').blur();
}

test.describe('Historial de rama en móvil', () => {
  test.skip(!DEMO_PASSWORD, 'Define E2E_DEMO_PASSWORD.');

  test('registra la rama actual, rechaza dos principales y cambia de rama', async ({ page }) => {
    await signIn(page, 'demo.nuevo', DEMO_PASSWORD!, '/perfil/historial');
    const dialog = page.getByRole('dialog');
    const save = page.getByTestId('save').getByRole('button');
    const rows = page.getByTestId('data-table-row');
    const currentRow = page.locator('[data-testid="data-table-row"][aria-current="true"]');
    const add = page.getByTestId('add-record').getByRole('button');

    await test.step('sin historial ofrece registrar la rama actual', async () => {
      await expect(
        page.getByTestId('empty-state'),
        'demo.nuevo ya tiene historial: vuelve a cargar la demo',
      ).toBeVisible();
      await page.getByTestId('empty-state-action').getByRole('button').click();
      await expect(page.locator('#branch-record-group')).toBeFocused();
      await expectNoHorizontalOverflow(page);
    });

    await test.step('un fin anterior al inicio no se guarda', async () => {
      await fillRecord(page, 'CUBS', '2020-03-01');
      await page.locator('#branch-record-end').fill('2020-02-29');
      await page.locator('#branch-record-end').blur();
      await save.click();
      await expect(page.locator('#branch-record-end')).toHaveAttribute('aria-invalid', 'true');
      await expect(dialog).toBeVisible();
    });

    await test.step('guarda con Enter y queda como rama actual', async () => {
      await page.locator('#branch-record-end').fill('');
      await page.locator('#branch-record-end').press('Enter');
      await expect(dialog).toHaveCount(0);
      await expect(page.getByTestId('toast')).toHaveAttribute('data-kind', 'success');
      await expect(page.getByTestId('current-branch')).toContainText('Lobatos');
      await expect(currentRow.locator('[data-column="branchName"]')).toContainText('Lobatos');
      await expect(currentRow.locator('[data-status="CURRENT"]')).toBeVisible();
      await expect(currentRow.locator('[data-status="PRIMARY"]')).toBeVisible();
      await expectTouchable(currentRow.getByRole('button'));
      await expectNoHorizontalOverflow(page);
    });

    await test.step('rechaza un segundo principal vigente, con el error en el diálogo', async () => {
      await add.click();
      await fillRecord(page, 'ROVERS', '2024-02-01');
      await save.click();
      await expect(dialog.getByRole('alert')).toBeVisible();
      await expect(dialog.getByRole('alert')).toBeInViewport();
      await page.getByTestId('cancel').getByRole('button').click();
      await expect(dialog).toHaveCount(0);
      await expect(rows).toHaveCount(1);
    });

    await test.step('cierra el registro y agrega el nuevo principal', async () => {
      await currentRow.getByTestId('close-record').getByRole('button').click();
      await expect(page.locator('#branch-record-end')).toBeFocused();
      await page.locator('#branch-record-end').fill('2024-01-31');
      await page.locator('#branch-record-end').blur();
      await save.click();
      await expect(dialog).toHaveCount(0);
      await expect(currentRow).toHaveCount(0);

      await add.click();
      await fillRecord(page, 'ROVERS', '2024-02-01');
      await save.click();
      await expect(dialog).toHaveCount(0);
      await expect(page.getByTestId('current-branch')).toContainText('Rovers');
      await expect(rows).toHaveCount(2);
      await expect(currentRow.locator('[data-column="branchName"]')).toContainText('Rovers');
      const past = rows.filter({ hasText: 'Lobatos' });
      await expect(past.locator('[data-status="CURRENT"]')).toHaveCount(0);
      await expect(past.locator('[data-column="endDate"]')).toContainText('31/01/24');
    });
  });

  test('otro dirigente no ve ese historial', async ({ page }) => {
    await signIn(page, 'demo.asesora', DEMO_PASSWORD!, '/perfil/historial');

    await expect(page.getByTestId('data-table-row')).toHaveCount(1);
  });
});
