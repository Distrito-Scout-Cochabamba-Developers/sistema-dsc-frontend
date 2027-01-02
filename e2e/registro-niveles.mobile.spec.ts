/**
 * E2E móvil (perfil `mobile-chromium`, Pixel 7) de la historia 3.1: registro y retiro manual de niveles.
 * Real: navegador + frontend + backend + Postgres, sin mocks.
 *
 * Mismos prerrequisitos que `historial-formativo.mobile.spec.ts` (base desechable con la demo y
 * `E2E_DEMO_PASSWORD`). Cada prueba prepara los niveles por la API: se puede repetir.
 */
import { readFile } from 'node:fs/promises';

import { expect, test, type Locator, type Page } from '@playwright/test';

import { DEMO_PASSWORD, expectNoHorizontalOverflow, expectTouchable, signIn } from './support';
import { ApiUser } from './training-levels.api';

const NOEL = { ci: '99001003', username: 'demo.nuevo', name: 'Noel' };
/** Puede iniciar su cuadernillo; la prueba solo busca asesor, no envía la solicitud. */
const LEADER_LOOKING_FOR_ADVISOR = 'demo.dirigente';
const MANAGER = { username: 'responsable.formacion', name: 'Responsable Prueba' };
const SECRETARY = 'maricel.rocha';
const COORDINATOR = { username: 'daniel.vargas', name: 'Daniel Vargas' };
const DATE_TIME = /\d{2}\/\d{2}\/\d{2}.*\d{2}:\d{2}/;

const CERTIFICATE = {
  name: 'Certificación de Noel.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n'),
};

test.describe('Registro y retiro de niveles en móvil', () => {
  test.skip(!DEMO_PASSWORD, 'Define E2E_DEMO_PASSWORD.');

  let manager: ApiUser;
  let noelId: number;

  test.beforeEach(async ({ request }) => {
    manager = await ApiUser.signIn(request, MANAGER.username);
    noelId = await manager.personIdOf(NOEL.ci);
  });

  test.afterEach(() => manager.resetLevels(noelId));

  test('escenarios 1 y 2: registra un nivel, el dirigente lo ve y repetirlo se rechaza', async ({
    page,
    browser,
  }) => {
    await manager.resetLevels(noelId);
    await signIn(page, MANAGER.username, DEMO_PASSWORD!, '/formacion/dirigentes');

    await test.step('completa el formulario y registra con certificado', async () => {
      await page.getByTestId('register-level-link').click();
      await page.locator('#grant-level-leader').fill(NOEL.ci);
      await page.getByTestId('person-search-option').click();
      await expect(page.getByTestId('grant-level-leader')).toContainText(NOEL.name);
      await fillLevel(page, 'PJ', 'IM III');
      await page.locator('#grant-level-certificate').setInputFiles(CERTIFICATE);
      await expectTouchable(
        page.locator('form select, form #grant-level-date, form app-button button'),
      );
      await expectNoHorizontalOverflow(page);

      await submitButton(page).click();

      await expect(page).toHaveURL(`/formacion/dirigentes/${noelId}/niveles`);
      await expect(page.getByTestId('toast')).toHaveAttribute('data-kind', 'success');
    });

    await test.step('la lista muestra origen, quién y cuándo', async () => {
      const row = currentRow(page);
      await expect(row).toHaveCount(1);
      await expect(row.locator('[data-status="MANUAL_REGISTRATION"]')).toBeVisible();
      await expect(row).toContainText('10/05/24');
      await expect(row.locator('[data-column="registration"]')).toContainText(MANAGER.name);
      await expect(row.locator('[data-column="registration"]')).toContainText(DATE_TIME);
      await expectNoHorizontalOverflow(page);
    });

    await test.step('su certificado se descarga con el mismo nombre y contenido', async () => {
      await expectTouchable(currentRow(page).getByRole('button'));
      await expectCertificateDownload(page);
    });

    await test.step('la Secretaría Distrital también lo descarga', async () => {
      const context = await browser.newContext();
      const secretaryPage = await context.newPage();
      await signIn(
        secretaryPage,
        SECRETARY,
        DEMO_PASSWORD!,
        `/formacion/dirigentes/${noelId}/niveles`,
      );
      await expectCertificateDownload(secretaryPage);
      await expectNoHorizontalOverflow(secretaryPage);
      await context.close();
    });

    await test.step('el dirigente lo ve en su historial', async () => {
      const context = await browser.newContext();
      const leaderPage = await context.newPage();
      await signIn(leaderPage, NOEL.username, DEMO_PASSWORD!, '/formacion/historial');
      const row = leaderPage.getByTestId('levels-table').getByTestId('data-table-row');
      await expect(row).toHaveCount(1);
      await expect(row.locator('[data-status="MANUAL_REGISTRATION"]')).toBeVisible();
      await expect(row).toContainText(MANAGER.name);
      await expect(row).toContainText(DATE_TIME);
      await context.close();
    });

    await test.step('el mismo nivel se rechaza en su campo', async () => {
      await page.getByTestId('register-level').click();
      await expect(page.getByTestId('grant-level-leader')).toContainText(NOEL.name);
      await fillLevel(page, 'PJ', 'IM III');
      const level = page.locator('#grant-level-level');
      await expect(level).not.toHaveAttribute('aria-invalid');
      await submitButton(page).click();

      await expect(page.getByTestId('grant-level-level-error')).toBeVisible();
      await expect(level).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator('#grant-level-line')).not.toHaveAttribute('aria-invalid');
      await expect(page).toHaveURL(/registrar-nivel/);
      await expectNoHorizontalOverflow(page);
      expect((await manager.levelsOf(noelId)).filter(({ current }) => current)).toHaveLength(1);

      await level.selectOption('IM I-II');
      await expect(level).not.toHaveAttribute('aria-invalid');
    });
  });

  test('una fecha futura no se envía', async ({ page }) => {
    await signIn(
      page,
      MANAGER.username,
      DEMO_PASSWORD!,
      `/formacion/dirigentes/registrar-nivel?personId=${noelId}`,
    );
    let sent = false;
    page.on('request', (request) => {
      sent ||= request.method() === 'POST' && request.url().endsWith('/training-levels');
    });

    await fillLevel(page, 'PJ', 'IM III', `31/12/${new Date().getFullYear() + 1}`);
    await submitButton(page).click();

    await expect(page.getByTestId('grant-level-date-error')).toBeVisible();
    expect(sent).toBe(false);
  });

  test('escenarios 4, 5 y 6: con los dos niveles es elegible; sin motivo no se retira y al retirar deja de serlo', async ({
    page,
    browser,
  }) => {
    await manager.resetLevels(noelId, 'IM III', 'ASESOR_PERSONAL_FORMACION');
    const searchContext = await browser.newContext();
    const searcher = await searchContext.newPage();
    await signIn(searcher, LEADER_LOOKING_FOR_ADVISOR, DEMO_PASSWORD!, '/formacion/cuadernillo');
    await expect(await searchAdvisor(searcher)).toHaveCount(1);

    await signIn(
      page,
      COORDINATOR.username,
      DEMO_PASSWORD!,
      `/formacion/dirigentes/${noelId}/niveles`,
    );
    const row = currentRow(page).filter({ hasText: 'Insignia de Madera III' });
    const dialog = page.getByRole('dialog');
    const reason = dialog.getByRole('textbox');
    const reasonText = `Registrado por error (${Date.now()})`;
    const confirm = page.getByTestId('reason-dialog-confirm').getByRole('button');

    await test.step('sin motivo no se puede retirar y el nivel sigue vigente', async () => {
      await row.getByTestId('withdraw-level').getByRole('button').click();
      await expect(confirm).toBeDisabled();
      await reason.fill('   ');
      await expect(confirm).toBeDisabled();
      await expectTouchable(dialog.getByRole('button'));
      await expectNoHorizontalOverflow(page);
      await page.getByTestId('reason-dialog-cancel').getByRole('button').click();
      await expect(dialog).toHaveCount(0);
      await expect(row).toHaveCount(1);
    });

    await test.step('con motivo queda retirado, con quién y cuándo', async () => {
      await row.getByTestId('withdraw-level').getByRole('button').click();
      await reason.fill(reasonText);
      await confirm.click();

      await expect(dialog).toHaveCount(0);
      await expect(page.getByTestId('toast')).toHaveAttribute('data-kind', 'success');
      await expect(row).toHaveCount(0);
      const withdrawal = withdrawnRows(page)
        .getByTestId('level-withdrawal')
        .filter({ hasText: reasonText });
      await expect(withdrawal).toHaveCount(1);
      await expect(withdrawal).toContainText(COORDINATOR.name);
      await expect(withdrawal).toContainText(DATE_TIME);
      await expectNoHorizontalOverflow(page);
    });

    await test.step('ya no aparece como asesor ni en su historial', async () => {
      await searcher.reload();
      await expect(await searchAdvisor(searcher)).toHaveCount(0);
      await page.getByTestId('back-to-leader-history').click();
      await expect(page.getByTestId('levels-table').getByTestId('data-table-row')).toHaveCount(1);
    });
    await searchContext.close();
  });

  test('escenario 9: tras el retiro se registra otra vez y el retiro anterior se conserva', async ({
    page,
  }) => {
    const [first] = await manager.resetLevels(noelId, 'IM III');
    await manager.withdraw(noelId, first!.id, 'Retiro anterior');
    await signIn(page, MANAGER.username, DEMO_PASSWORD!, `/formacion/dirigentes/${noelId}/niveles`);
    const withdrawnBefore = await withdrawnRows(page).count();

    await page.getByTestId('register-level').click();
    await expect(page.getByTestId('grant-level-leader')).toContainText(NOEL.name);
    await fillLevel(page, 'PJ', 'IM III');
    await submitButton(page).click();

    await expect(currentRow(page)).toHaveCount(1);
    await expect(withdrawnRows(page)).toHaveCount(withdrawnBefore);
    await expect(withdrawnRows(page).filter({ hasText: 'Retiro anterior' }).first()).toBeVisible();
  });

  test('escenarios 3 y 8: la Secretaría Distrital consulta, pero no registra ni retira', async ({
    page,
  }) => {
    await manager.resetLevels(noelId, 'IM III');
    await signIn(page, SECRETARY, DEMO_PASSWORD!, `/formacion/dirigentes/${noelId}/niveles`);
    await expect(currentRow(page)).toHaveCount(1);
    await expect(page.getByTestId('withdraw-level')).toHaveCount(0);
    await expect(page.getByTestId('register-level')).toHaveCount(0);

    await page.goto('/formacion/dirigentes/registrar-nivel');
    await expect(page).not.toHaveURL(/registrar-nivel/);
  });
});

function submitButton(page: Page): Locator {
  return page.getByTestId('grant-level-submit').getByRole('button');
}

async function fillLevel(
  page: Page,
  lineCode: string,
  levelCode: string,
  date = '10/05/24',
): Promise<void> {
  await page.locator('#grant-level-line').selectOption(lineCode);
  await page.locator('#grant-level-level').selectOption(levelCode);
  await page.locator('#grant-level-date').fill(date);
  await page.locator('#grant-level-date').blur();
}

function rows(page: Page, status: string): Locator {
  return page
    .getByTestId('leader-levels-table')
    .getByTestId('data-table-row')
    .filter({ has: page.locator(`[data-status="${status}"]`) });
}

function currentRow(page: Page): Locator {
  return rows(page, 'LEVEL_CURRENT');
}

function withdrawnRows(page: Page): Locator {
  return rows(page, 'LEVEL_WITHDRAWN');
}

async function expectCertificateDownload(page: Page): Promise<void> {
  const downloading = page.waitForEvent('download');
  await currentRow(page).getByTestId('level-certificate').getByRole('button').click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe(CERTIFICATE.name);
  expect((await readFile(await download.path())).equals(CERTIFICATE.buffer)).toBe(true);
}

/** Abre la elección de asesor y devuelve las opciones con el nombre de Noel, ya terminada la búsqueda. */
async function searchAdvisor(page: Page): Promise<Locator> {
  await page.getByTestId('empty-state').getByRole('button').click();
  const searched = page.waitForResponse(
    (response) => response.url().includes(`search=${NOEL.name}`) && response.ok(),
  );
  await page.locator('#advisor-search').fill(NOEL.name);
  await searched;
  await expect(page.getByTestId('person-search-searching')).toHaveCount(0);
  return page.getByTestId('person-search-option').filter({ hasText: NOEL.name });
}
