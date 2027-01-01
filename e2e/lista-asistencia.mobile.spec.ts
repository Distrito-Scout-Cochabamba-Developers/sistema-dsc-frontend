/**
 * E2E móvil (perfil `mobile-chromium`, Pixel 7) de la lista de asistencia por sesión.
 * Real: navegador + frontend + backend + Postgres, sin mocks.
 *
 * Prerrequisitos:
 * - Backend en :5090 con la demo recién cargada en una base local desechable: `npm run db:demo`
 *   en `sistema-dsc-backend` BORRA la base configurada. La demo trae las sesiones necesarias.
 * - Dos Disertantes de sesiones distintas y la contraseña común de la demo (`DSC_SEED_PASSWORD`):
 *     $env:E2E_DISERTANTE_IDENTIFIER = "demo.disertante"
 *     $env:E2E_OTRO_DISERTANTE_IDENTIFIER = "demo.dirigente"
 *     $env:E2E_DISERTANTE_PASSWORD = "<contraseña-local>"
 *   Sin estas variables se omiten las pruebas que inician sesión.
 * - El primer Disertante necesita una sesión por anotar, con dos inscritos o más y al menos un
 *   Rover sin cuenta, y una sesión cancelada.
 *
 * Repetición: anotar una lista es definitivo, así que cada ejecución consume una sesión por anotar.
 * La demo trae una, en curso durante tres horas: para repetir la anotación, vuelve a cargarla.
 * Las demás pruebas se pueden repetir sin preparación.
 *
 * Ejecutar: pnpm exec playwright test lista-asistencia --project=mobile-chromium --reporter=line
 */
import { expect, test, type Locator, type Page } from '@playwright/test';

// Sin depender de @types/node (no está en devDependencies): Playwright corre en Node.
const env =
  (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const DISERTANTE = env['E2E_DISERTANTE_IDENTIFIER'];
const OTRO_DISERTANTE = env['E2E_OTRO_DISERTANTE_IDENTIFIER'];
const PASSWORD = env['E2E_DISERTANTE_PASSWORD'];

const SESSIONS_PATH = '/formacion/asistencia';
const MIN_TOUCH_HEIGHT = 44;

/** Inscrito tal como lo entrega `GET /api/v1/sessions/:id/attendance-list`. */
interface AttendeeResponse {
  readonly enrollmentId: number;
  readonly firstName: string;
  readonly lastName: string;
  readonly ciNumber: string;
  readonly attendeeType: string;
}

/** Inicia sesión y abre la pantalla de sesiones del usuario. */
async function openSessionsAs(page: Page, identifier: string): Promise<void> {
  await page.goto(`/auth/login?returnUrl=${encodeURIComponent(SESSIONS_PATH)}`);
  await page.locator('input[autocomplete="username"]').fill(identifier);
  await page.locator('input[autocomplete="current-password"]').fill(PASSWORD!);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(SESSIONS_PATH);
  await expect(page.getByTestId('attendance-session').first()).toBeVisible();
}

/** Falla si la página genera scroll horizontal en el viewport móvil. */
async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, 'la página no debe desbordar el ancho del viewport').toBeLessThanOrEqual(0);
}

/** Falla si no hay controles o si alguno mide menos de 44px de alto. */
async function expectTouchable(controls: Locator): Promise<void> {
  const heights = await controls.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().height),
  );
  expect(heights.length, 'debe haber controles que medir').toBeGreaterThan(0);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(MIN_TOUCH_HEIGHT);
}

/** Falla si la pantalla ofrece marcar o guardar la asistencia. */
async function expectNotRecordable(page: Page): Promise<void> {
  await expect(page.getByRole('main').getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByTestId('attendance-checklist-toggle-all')).toHaveCount(0);
  await expect(page.getByTestId('attendance-list-save')).toHaveCount(0);
}

test.describe('Lista de asistencia por sesión en móvil', () => {
  test.describe('con sesión de Disertante', () => {
    test.skip(
      !DISERTANTE || !OTRO_DISERTANTE || !PASSWORD,
      'Define E2E_DISERTANTE_IDENTIFIER, E2E_OTRO_DISERTANTE_IDENTIFIER y E2E_DISERTANTE_PASSWORD.',
    );

    test('anota presentes y ausentes, y la lista queda en solo lectura con su autor', async ({
      page,
    }) => {
      await openSessionsAs(page, DISERTANTE!);

      const pending = page
        .getByTestId('attendance-pending')
        .getByTestId('attendance-session')
        .first();

      await test.step('sus sesiones se usan desde el celular', async () => {
        await expectNoHorizontalOverflow(page);
        await expectTouchable(page.getByTestId('attendance-session'));
        await expectTouchable(page.getByTestId('attendance-status-filter').getByRole('combobox'));
        await expect(
          pending,
          'el Disertante no tiene sesiones por anotar: vuelve a cargar la demo',
        ).toBeVisible();
      });

      const listLoaded = page.waitForResponse(
        (response) =>
          response.request().method() === 'GET' && response.url().endsWith('/attendance-list'),
      );
      await pending.click();
      const { attendees } = (await (await listLoaded).json()) as { attendees: AttendeeResponse[] };
      const listUrl = page.url();

      const rows = page.getByTestId('attendance-checklist-item');
      const checkboxes = rows.getByRole('checkbox');
      const rowOf = (attendee: AttendeeResponse) =>
        page.locator(
          `[data-testid="attendance-checklist-item"][data-attendee-id="${attendee.enrollmentId}"]`,
        );

      await test.step('la lista incluye a todos los inscritos, sin marcar', async () => {
        expect(attendees.length).toBeGreaterThan(1);
        await expect(checkboxes).toHaveCount(attendees.length);
        await expect(rows.getByRole('checkbox', { checked: true })).toHaveCount(0);
      });

      await test.step('el Rover sin cuenta se identifica por nombres, apellidos y Carnet de Identidad', async () => {
        const rover = attendees.find((a) => a.attendeeType === 'ROVER_WITHOUT_ACCOUNT');
        expect(rover, 'la sesión necesita un Rover sin cuenta inscrito').toBeDefined();
        const row = rowOf(rover!);
        await expect(row.getByTestId('attendance-checklist-name')).toContainText(rover!.firstName);
        await expect(row.getByTestId('attendance-checklist-name')).toContainText(rover!.lastName);
        await expect(row.getByTestId('attendance-checklist-ci')).toContainText(rover!.ciNumber);
        await expect(row.getByTestId('attendance-checklist-type')).toHaveAttribute(
          'data-attendee-type',
          'ROVER_WITHOUT_ACCOUNT',
        );
      });

      await test.step('los nombres se leen completos y los controles se pueden tocar', async () => {
        const clipped = await rows
          .getByTestId('attendance-checklist-name')
          .evaluateAll((names) => names.filter((n) => n.scrollWidth > n.clientWidth).length);
        expect(clipped, 'ningún nombre debe quedar recortado').toBe(0);
        await expectNoHorizontalOverflow(page);
        await expectTouchable(rows.locator('label'));
        await expectTouchable(page.getByTestId('attendance-checklist-toggle-all'));
        await expectTouchable(page.getByTestId('attendance-list-back'));
        await expectTouchable(page.getByTestId('attendance-list-save').getByRole('button'));
        await expect(page.getByTestId('attendance-list-save')).toBeInViewport();
      });

      const absent = attendees[0]!;
      const presentCount = attendees.length - 1;

      await test.step('marca a todos, deja a uno ausente y guarda', async () => {
        await page.getByTestId('attendance-checklist-toggle-all').click();
        await expect(rows.getByRole('checkbox', { checked: true })).toHaveCount(attendees.length);
        await rowOf(absent).locator('label').tap();
        await expect(rowOf(absent).getByRole('checkbox')).not.toBeChecked();
        await expect(page.getByTestId('attendance-checklist-present-count')).toHaveText(
          String(presentCount),
        );
        await page.getByTestId('attendance-list-save').getByRole('button').click();
      });

      const expectRecorded = async (): Promise<void> => {
        await expect(page.getByTestId('attendance-list-recorded-by')).toBeVisible();
        await expectNotRecordable(page);
        await expect(rows).toHaveCount(attendees.length);
        await expect(
          rows.locator('[data-testid="attendance-checklist-status"][data-present="true"]'),
        ).toHaveCount(presentCount);
        await expect(rowOf(absent).getByTestId('attendance-checklist-status')).toHaveAttribute(
          'data-present',
          'false',
        );
      };

      await test.step('confirma el guardado y pasa a solo lectura', async () => {
        await expect(page.getByTestId('toast')).toHaveAttribute('data-kind', 'success');
        await expectRecorded();
        await expectNoHorizontalOverflow(page);
      });

      await test.step('al volver a abrirla sigue anotada, con el Disertante como autor', async () => {
        const me = page.waitForResponse((response) => response.url().endsWith('/auth/me'));
        await page.goto(listUrl);
        const { username, fullName } = (await (await me).json()) as {
          username: string;
          fullName: string;
        };
        expect(username).toBe(DISERTANTE);
        await expectRecorded();
        await expect(page.getByTestId('attendance-list-recorded-by')).toContainText(fullName);
      });

      await test.step('deja de estar entre las sesiones por anotar', async () => {
        await page.getByTestId('attendance-list-back').click();
        const path = new URL(listUrl).pathname;
        await expect(
          page.getByTestId('attendance-settled').locator(`a[href="${path}"]`),
        ).toHaveAttribute('data-status', 'recorded');
      });
    });

    test('una sesión cancelada no se puede anotar', async ({ page }) => {
      await openSessionsAs(page, DISERTANTE!);

      await page
        .locator('[data-testid="attendance-session"][data-status="cancelled"]')
        .first()
        .click();

      await expect(page.getByTestId('attendance-list-unavailable')).toHaveAttribute(
        'data-reason',
        'cancelled',
      );
      await expectNotRecordable(page);
      await expectNoHorizontalOverflow(page);
    });

    test('un Disertante no accede a la sesión de otro', async ({ page, browser }) => {
      await openSessionsAs(page, DISERTANTE!);
      const foreignPath = await page
        .getByTestId('attendance-session')
        .first()
        .getAttribute('href');

      const otherContext = await browser.newContext();
      const otherPage = await otherContext.newPage();
      await openSessionsAs(otherPage, OTRO_DISERTANTE!);
      await expect(otherPage.locator(`a[href="${foreignPath}"]`)).toHaveCount(0);

      const rejected = otherPage.waitForResponse((response) =>
        response.url().endsWith('/attendance-list'),
      );
      await otherPage.goto(foreignPath!);

      expect((await rejected).status()).toBe(403);
      await expect(otherPage.getByTestId('state-card')).toBeVisible();
      await expect(otherPage.getByTestId('attendance-checklist-item')).toHaveCount(0);
      await expectNotRecordable(otherPage);
      await expectNoHorizontalOverflow(otherPage);
      await otherContext.close();
    });
  });

  test('la ruta antigua del autorregistro ya no está disponible', async ({ page }) => {
    await page.goto('/asistencia/1');

    await expect(page).toHaveURL('/');
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByTestId('attendance-checklist-item')).toHaveCount(0);
  });
});
