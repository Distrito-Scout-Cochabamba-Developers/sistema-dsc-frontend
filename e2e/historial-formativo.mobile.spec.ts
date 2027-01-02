/**
 * E2E móvil (perfil `mobile-chromium`, Pixel 7) de la historia 3.5: módulos aprobados e historial formativo.
 * Real: navegador + frontend + backend + Postgres, sin mocks.
 *
 * Prerrequisitos: backend en :5090 con la demo cargada en una base local desechable (`npm run db:demo`
 * en `sistema-dsc-backend` BORRA la base configurada) y la contraseña común de sus cuentas:
 *   $env:E2E_DEMO_PASSWORD = "<contraseña-local>"
 * Cada ejecución registra un módulo previo más en `demo.nuevo`; se puede repetir mientras queden módulos.
 */
import { expect, test } from '@playwright/test';

import { DEMO_PASSWORD, expectNoHorizontalOverflow, signIn } from './support';

/** Cualquier persona que no sea `demo.nuevo`; el rechazo no depende de que exista. */
const OTHER_LEADER_ID = 1;

const CERTIFICATE = {
  name: 'certificado.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n'),
};

test.describe('Historial formativo en móvil', () => {
  test.skip(!DEMO_PASSWORD, 'Define E2E_DEMO_PASSWORD.');

  test('el Responsable de Formación registra un módulo previo y el dirigente lo ve en su historial', async ({
    page,
    browser,
  }) => {
    await signIn(page, 'responsable.formacion', DEMO_PASSWORD!, '/formacion/dirigentes');
    const dialog = page.getByRole('dialog');
    const submit = page.getByTestId('prior-module-submit').getByRole('button');
    let moduleName = '';

    await test.step('busca al dirigente y abre su historial', async () => {
      await page.locator('#leader-search-input').fill('Noel');
      await page.getByTestId('person-search-option').first().click();
      await expect(page).toHaveURL(/\/formacion\/dirigentes\/\d+\/historial$/);
      await expect(page.getByTestId('history-leader')).toContainText('Noel');
    });

    await test.step('sin certificado no se registra', async () => {
      const listed = await page
        .getByTestId('modules-table')
        .locator('[data-column="module"]')
        .allInnerTexts();
      await page.getByTestId('register-prior-module').getByRole('button').click();
      const options = page.locator('#prior-module-module option:not([value=""])');
      await expect(options.first()).toBeAttached();
      const names = (await options.allInnerTexts()).map((name) => name.trim());
      moduleName = names.find((name) => !listed.some((text) => text.includes(name)))!;
      await page.locator('#prior-module-module').selectOption({ label: moduleName });
      await page.locator('#prior-module-date').fill('2023-05-10');
      await page.locator('#prior-module-date').blur();
      await submit.click();
      await expect(dialog.getByRole('alert').first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });

    await test.step('con certificado queda aprobado, no presentable y con quién lo registró', async () => {
      await page.locator('#prior-module-certificate').setInputFiles(CERTIFICATE);
      await expect(page.getByTestId('file-upload-item')).toHaveCount(1);
      await submit.click();
      await expect(dialog).toHaveCount(0);
      await expect(page.getByTestId('toast')).toHaveAttribute('data-kind', 'success');

      const row = page.getByTestId('modules-table').getByTestId('data-table-row').filter({ hasText: moduleName });
      await expect(row.locator('[data-status="APPROVED"]')).toBeVisible();
      await expect(row.locator('[data-status="NOT_PRESENTABLE"]')).toBeVisible();
      await expect(row.locator('[data-status="MANUAL_REGISTRATION"]')).toBeVisible();
      await expect(row).toContainText('10/05/23');
      await expectNoHorizontalOverflow(page);
    });

    await test.step('el dirigente lo ve en su propio historial', async () => {
      const context = await browser.newContext();
      const leaderPage = await context.newPage();
      await signIn(leaderPage, 'demo.nuevo', DEMO_PASSWORD!, '/formacion/historial');
      const row = leaderPage
        .getByTestId('modules-table')
        .getByTestId('data-table-row')
        .filter({ hasText: moduleName });
      await expect(row.locator('[data-status="MANUAL_REGISTRATION"]')).toBeVisible();
      await context.close();
    });
  });

  test('un dirigente no abre el historial de otro', async ({ page }) => {
    let requested = false;
    page.on('request', (request) => {
      requested ||= /\/leaders\/\d+\/training-history/.test(request.url());
    });
    await signIn(page, 'demo.nuevo', DEMO_PASSWORD!, '/formacion/historial');
    await page.goto(`/formacion/dirigentes/${OTHER_LEADER_ID}/historial`);

    await expect(page).not.toHaveURL(/\/formacion\/dirigentes/);
    await expect(page.getByTestId('history-leader')).toHaveCount(0);
    expect(requested).toBe(false);
  });
});
