/**
 * Inscribirse y cancelar la inscripción desde la portada y el calendario, en móvil y escritorio.
 *
 * Simula la API con estado: la inscripción cambia lo que después devuelve el calendario. No
 * necesita backend.
 *
 * Ejecutar: npx playwright test e2e/inscripcion-modulos.spec.ts --project=chromium
 */
import { type Locator, type Page, type Route, expect, test } from '@playwright/test';

const PJ = { code: 'PJ', name: 'Programa de Jóvenes' };
const GI = { code: 'GI', name: 'Gestión Institucional' };
const AE = { code: 'AE', name: 'Adultos en el Escultismo' };
const WOOD_BADGE = { code: 'IM I-II', name: 'Insignia de Madera I-II' };
const GROUP_LEVEL = { code: 'NIVEL_GRUPO', name: 'Nivel Grupo' };

/** Hoy fijo: las sesiones de enero de 2027 quedan siempre en el futuro y en el mes siguiente. */
const NOW = new Date('2026-12-28T10:00:00-04:00');

type Schedule = readonly [startsAt: string, endsAt: string];

function programming(
  id: number,
  moduleName: string,
  lines: readonly { code: string; name: string }[],
  mandatoryLevels: readonly { code: string; name: string }[],
  schedules: readonly Schedule[],
) {
  return {
    id,
    moduleCode: String(100 + id),
    moduleName,
    moduleTypeCode: lines[0]!.code,
    moduleTypeName: lines[0]!.name,
    lines,
    mandatoryLevels,
    schedules: schedules.map(([startsAt, endsAt]) => ({ startsAt, endsAt })),
    startsAt: schedules[0]![0],
    endsAt: schedules.at(-1)![1],
    location: 'Casa Distrital Cochabamba',
    status: 'SCHEDULED',
    capacity: 20,
    enrolledCount: 0,
    remainingSeats: 20,
    isEnrolled: false,
    isEnrollmentOpen: true,
    canCancelEnrollment: false,
    instructor: null,
    instructors: [],
  };
}

function programmings() {
  return [
    programming(1, 'Primeros auxilios', [AE, GI, PJ], [WOOD_BADGE], [
      ['2027-01-01T20:00:00-04:00', '2027-01-01T21:30:00-04:00'],
      ['2027-01-03T09:00:00-04:00', '2027-01-03T12:00:00-04:00'],
      ['2027-01-04T17:00:00-04:00', '2027-01-04T18:00:00-04:00'],
    ]),
    programming(2, 'Gestión de grupos scout', [GI], [GROUP_LEVEL], [
      ['2027-01-06T19:00:00-04:00', '2027-01-06T21:00:00-04:00'],
    ]),
  ];
}

/** Siete programaciones: dos páginas completas y una con un solo módulo. */
function manyProgrammings() {
  return [
    ...programmings(),
    ...[3, 4, 5, 6, 7].map((id) =>
      programming(id, `Módulo ${id}`, [PJ], [], [
        [`2027-01-${10 + id}T19:00:00-04:00`, `2027-01-${10 + id}T21:00:00-04:00`],
      ]),
    ),
  ];
}

/** Escrituras recibidas por la API simulada, como `MÉTODO id`. */
type Writes = string[];

async function openAs(
  page: Page,
  path: string,
  options: {
    readonly signedIn: boolean;
    readonly rejectEnrollment?: string;
    /** Guarda las escrituras, pero corta la conexión antes de responder. */
    readonly loseResponses?: boolean;
    readonly sessions?: ReturnType<typeof programmings>;
  },
): Promise<Writes> {
  const writes: Writes = [];
  let sessions = options.sessions ?? programmings();
  const setEnrolled = (id: number, isEnrolled: boolean) => {
    sessions = sessions.map((session) =>
      session.id === id
        ? {
            ...session,
            isEnrolled,
            canCancelEnrollment: isEnrolled,
            remainingSeats: isEnrolled ? 19 : 20,
          }
        : session,
    );
    return sessions.find((session) => session.id === id)!;
  };

  await page.clock.setFixedTime(NOW);
  if (options.signedIn) {
    await page.addInitScript(() => {
      sessionStorage.setItem(
        'dsc.auth.session',
        JSON.stringify({ token: 'prueba', expiresAt: '2099-01-01T00:00:00Z', persist: false }),
      );
    });
  }
  await page.route('**/api/v1/**', (route) => route.fulfill({ json: [] }));
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({
      json: { id: 1, personId: 1, username: 'ana', email: 'ana@example.test', roles: [] },
    }),
  );
  await page.route('**/api/v1/me/notifications/unread-count', (route) =>
    route.fulfill({ json: { unreadCount: 0 } }),
  );
  await page.route('**/api/v1/me/booklets', (route) =>
    route.fulfill({
      json: {
        start: { canStart: true, levelCode: WOOD_BADGE.code, levelName: WOOD_BADGE.name },
        booklets: [],
      },
    }),
  );
  await page.route('**/api/v1/me/training-history', (route) =>
    route.fulfill({ json: { leader: { fullName: 'Ana Rojas' }, levels: [], modules: [] } }),
  );
  await page.route('**/api/v1/calendar/sessions', (route) => route.fulfill({ json: sessions }));
  await page.route('**/api/v1/calendar/sessions/*/enrollments', (route) => {
    const id = Number(route.request().url().split('/').at(-2));
    writes.push(`${route.request().method()} ${id}`);
    if (options.rejectEnrollment) {
      sessions = sessions.map((session) =>
        session.id === id
          ? { ...session, status: 'FULL', remainingSeats: 0, isEnrollmentOpen: false }
          : session,
      );
      return route.fulfill({
        status: 409,
        contentType: 'application/problem+json',
        json: { status: 409, detail: options.rejectEnrollment },
      });
    }
    const session = setEnrolled(id, true);
    return options.loseResponses
      ? route.abort()
      : route.fulfill({ status: 201, json: { enrollmentId: 50, session } });
  });
  await page.route('**/api/v1/calendar/sessions/*/enrollments/me', (route) => {
    const id = Number(route.request().url().split('/').at(-3));
    writes.push(`${route.request().method()} ${id}`);
    const session = setEnrolled(id, false);
    return options.loseResponses ? route.abort() : route.fulfill({ json: session });
  });
  await page.goto(path);
  return writes;
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
}

const homeRow = (page: Page, id: number): Locator =>
  page.locator(`[data-testid="upcoming-module"][data-session-id="${id}"]`);

const homeOrder = (page: Page) =>
  page
    .getByTestId('upcoming-module')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-session-id')));

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
]) {
  test.describe(`Inscripción a módulos a ${viewport.width}px`, () => {
    test.use({ viewport });

    test('la portada da lo necesario para decidir', async ({ page }) => {
      await openAs(page, '/', { signedIn: true });

      const row = homeRow(page, 1);
      await expect(row.getByTestId('module-line-code')).toHaveText(['AE', 'GI', 'PJ']);
      await expect(row.getByTestId('module-date')).toHaveText([
        'Viernes 01/01/27, 20:00 a 21:30',
        'Domingo 03/01/27, 09:00 a 12:00',
        'Lunes 04/01/27, 17:00 a 18:00',
      ]);
      await expect(row.getByTestId('module-requirement')).toHaveAttribute(
        'data-requirement',
        'own',
      );
      await expect(homeRow(page, 2).getByTestId('module-requirement')).toHaveAttribute(
        'data-requirement',
        'other',
      );
      await expectNoHorizontalOverflow(page);
    });

    test('la portada inscribe en un clic y permite cancelar', async ({ page }) => {
      const writes = await openAs(page, '/', { signedIn: true });
      const row = homeRow(page, 2);

      await row.getByTestId('upcoming-module-enroll').getByRole('button').click();
      await expect(row).toHaveAttribute('data-state', 'enrolled');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(writes).toEqual(['POST 2']);
      expect(await homeOrder(page)).toEqual(['1', '2']);

      await row.getByRole('button').click();
      await page.getByTestId('cancel-enrollment-keep').getByRole('button').click();
      await expect(row).toHaveAttribute('data-state', 'enrolled');
      expect(writes).toEqual(['POST 2']);

      await row.getByRole('button').click();
      await expect(page.getByTestId('cancel-enrollment-module')).toHaveText(
        'Gestión de grupos scout',
      );
      await expectNoHorizontalOverflow(page);
      await page.getByTestId('cancel-enrollment-confirm').getByRole('button').click();
      await expect(row).toHaveAttribute('data-state', 'open');
      await expect(row).toBeFocused();
      expect(writes).toEqual(['POST 2', 'DELETE 2']);
      expect(await homeOrder(page)).toEqual(['1', '2']);
    });

    test('la portada pagina de a tres y conserva la página al inscribirse y cancelar', async ({
      page,
    }) => {
      const writes = await openAs(page, '/', { signedIn: true, sessions: manyProgrammings() });
      const pager = page.getByTestId('home-pager');
      const previous = page.getByTestId('home-pager-previous').getByRole('button');
      const next = page.getByTestId('home-pager-next').getByRole('button');

      await expect(page.getByTestId('upcoming-module')).toHaveCount(3);
      expect(await homeOrder(page)).toEqual(['1', '2', '3']);
      await expect(previous).toBeDisabled();
      expect((await next.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await next.scrollIntoViewIfNeeded();
      const position = await pager.boundingBox();

      await next.click();
      await expect(homeRow(page, 5)).toBeVisible();
      expect(await pager.boundingBox()).toEqual(position);
      const row = homeRow(page, 5);
      await row.getByTestId('upcoming-module-enroll').getByRole('button').click();
      await expect(row).toHaveAttribute('data-state', 'enrolled');
      await expect(row).toBeFocused();
      expect(await homeOrder(page)).toEqual(['4', '5', '6']);
      await row.getByTestId('upcoming-module-cancel').getByRole('button').click();
      await page.getByTestId('cancel-enrollment-confirm').getByRole('button').click();
      await expect(row).toHaveAttribute('data-state', 'open');
      expect(await homeOrder(page)).toEqual(['4', '5', '6']);
      expect(writes).toEqual(['POST 5', 'DELETE 5']);

      // Con el paginador arriba, la última página es más corta que lo desplazado.
      await pager.evaluate((element) =>
        window.scrollBy({ top: element.getBoundingClientRect().top - 100, behavior: 'instant' }),
      );
      await next.focus();
      const held = (await pager.boundingBox())!.y;
      await page.keyboard.press('Enter');
      await expect(homeRow(page, 7)).toBeVisible();
      expect(Math.abs((await pager.boundingBox())!.y - held)).toBeLessThanOrEqual(1);
      expect(await homeOrder(page)).toEqual(['7']);
      await expect(next).toBeDisabled();
      await expect(page.getByTestId('home-pager-range')).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(previous).toBeFocused();
      await expectNoHorizontalOverflow(page);

      await previous.click();
      await previous.click();
      await expect(homeRow(page, 1)).toBeVisible();
      expect(await homeOrder(page)).toEqual(['1', '2', '3']);
    });

    test('si el cupo se agotó, la portada muestra el motivo y el estado real', async ({ page }) => {
      const detail = 'El cupo de esta sesión se agotó.';
      await openAs(page, '/', { signedIn: true, rejectEnrollment: detail });
      const row = homeRow(page, 1);

      await row.getByTestId('upcoming-module-enroll').getByRole('button').click();
      await expect(page.getByText(detail)).toBeVisible();
      await expect(row).toHaveAttribute('data-state', 'full');
      await expect(row.getByTestId('upcoming-module-enroll')).toHaveCount(0);
    });

    test('si el cupo se agotó, el calendario cierra la confirmación y muestra el estado real', async ({
      page,
    }) => {
      const detail = 'El cupo de esta sesión se agotó.';
      const writes = await openAs(page, '/calendario', { signedIn: true, rejectEnrollment: detail });
      const item = page.locator('[data-session-id="1"]');

      await item.getByTestId('module-enroll').getByRole('button').click();
      await page.getByTestId('enroll-confirm').getByRole('button').click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByText(detail)).toBeVisible();
      await expect(item.getByTestId('module-status')).toHaveAttribute('data-state', 'full');
      await expect(item).toBeFocused();
      expect(writes).toEqual(['POST 1']);
    });

    test('si falla la lectura tras un conflicto, el calendario conserva los datos y permite actualizarlos', async ({
      page,
    }) => {
      const writes = await openAs(page, '/calendario', { signedIn: true, rejectEnrollment: 'Motivo' });
      const item = page.locator('[data-session-id="1"]');
      const dialog = page.getByRole('dialog');
      await item.getByTestId('module-enroll').getByRole('button').click();

      await page.route('**/api/v1/calendar/sessions', (route) => route.fulfill({ status: 503 }));
      await dialog.getByTestId('enroll-confirm').getByRole('button').click();
      await expect(dialog.getByTestId('outdated-notice')).toBeVisible();
      await expect(dialog.getByTestId('enroll-reason')).toBeFocused();
      await expect(dialog.getByTestId('enroll-confirm').getByRole('button')).toBeDisabled();
      await expectNoHorizontalOverflow(page);

      await dialog.getByTestId('enroll-close').getByRole('button').click();
      await expect(item.getByTestId('module-status')).toHaveAttribute('data-state', 'open');
      await expect(item.getByTestId('module-enroll').getByRole('button')).toBeDisabled();
      await expectNoHorizontalOverflow(page);

      await page.unroute('**/api/v1/calendar/sessions');
      await page.route('**/api/v1/calendar/sessions', (route) => route.fulfill({ json: programmings() }));
      await page.getByTestId('outdated-retry').getByRole('button').click();
      await expect(page.getByTestId('outdated-notice')).toHaveCount(0);
      await expect(item.getByTestId('module-enroll').getByRole('button')).toBeEnabled();
      await expect(item).toBeFocused();
      expect(writes).toEqual(['POST 1']);
    });

    test('si se pierde la respuesta, la portada muestra lo que se guardó', async ({ page }) => {
      const writes = await openAs(page, '/', { signedIn: true, loseResponses: true });
      const row = homeRow(page, 1);

      await row.getByTestId('upcoming-module-enroll').getByRole('button').click();
      await expect(row).toHaveAttribute('data-state', 'enrolled');
      await expect(row).toBeFocused();
      await expectNoHorizontalOverflow(page);
      await row.getByTestId('upcoming-module-cancel').getByRole('button').click();
      await page.getByTestId('cancel-enrollment-confirm').getByRole('button').click();
      await expect(row).toHaveAttribute('data-state', 'open');
      await expect(row).toBeFocused();
      expect(writes).toEqual(['POST 1', 'DELETE 1']);
    });

    test('si se pierde la respuesta, el calendario comprueba el estado antes de permitir otra', async ({
      page,
    }) => {
      const writes = await openAs(page, '/calendario', { signedIn: true, loseResponses: true });
      const item = page.locator('[data-session-id="1"]');
      const dialog = page.getByRole('dialog');
      await item.getByTestId('module-enroll').getByRole('button').click();

      const failRead = (route: Route) => route.fulfill({ status: 503 });
      await page.route('**/api/v1/calendar/sessions', failRead);
      await dialog.getByTestId('enroll-confirm').getByRole('button').click();
      await expect(dialog.getByTestId('outdated-notice')).toBeVisible();
      await expect(dialog.getByTestId('enroll-reason')).toBeFocused();
      await expect(dialog.getByTestId('enroll-confirm').getByRole('button')).toBeDisabled();
      await expectNoHorizontalOverflow(page);

      await page.unroute('**/api/v1/calendar/sessions', failRead);
      await dialog.getByTestId('outdated-retry').getByRole('button').click();
      await expect(dialog).toHaveCount(0);
      await expect(item.getByTestId('module-status')).toHaveAttribute('data-state', 'enrolled');
      await expect(item).toBeFocused();
      expect(writes).toEqual(['POST 1']);
    });

    test('si la lectura pierde el acceso, el calendario retira la lista y lleva el foco al título', async ({
      page,
    }) => {
      await openAs(page, '/calendario', { signedIn: true, rejectEnrollment: 'Motivo' });
      const item = page.locator('[data-session-id="1"]');
      await item.getByTestId('module-enroll').getByRole('button').click();
      await page.route('**/api/v1/calendar/sessions', (route) => route.fulfill({ status: 401 }));
      await page.getByTestId('enroll-confirm').getByRole('button').click();

      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(item).toHaveCount(0);
      await expect(page.getByTestId('calendar-title')).toBeFocused();
    });

    test('la portada pública no ofrece inscribirse', async ({ page }) => {
      await openAs(page, '/', { signedIn: false });

      await expect(page.getByTestId('upcoming-module')).toHaveCount(1);
      await expect(page.getByTestId('upcoming-module-enroll')).toHaveCount(0);
      await expectNoHorizontalOverflow(page);
    });

    test('el calendario marca cada día con sesión y muestra la programación', async ({ page }) => {
      await openAs(page, '/calendario', { signedIn: true });
      await page.getByRole('button', { name: 'Mes', exact: true }).click();
      await page.getByRole('button', { name: 'Mes siguiente' }).click();

      for (const day of ['01/01/27', '03/01/27', '04/01/27', '06/01/27']) {
        await expect(page.getByRole('button', { name: `${day}, 1 programación` })).toBeVisible();
      }
      await expect(page.getByRole('button', { name: /02\/01\/27$/ })).toBeVisible();

      await page.getByRole('button', { name: '03/01/27, 1 programación' }).click();
      const card = page.locator('app-module-detail-card');
      await expect(card).toHaveCount(1);
      await expect(card.getByTestId('module-line-code')).toHaveText(['AE', 'GI', 'PJ']);
      await expect(card.getByTestId('module-requirement')).toContainText(WOOD_BADGE.name);
      await expect(card.getByTestId('module-date')).toHaveCount(3);
      await expect(
        card.getByTestId('module-date').filter({ has: page.getByTestId('module-on-day') }),
      ).toContainText('03/01/27');
      await expectNoHorizontalOverflow(page);
    });

    test('el calendario inscribe con confirmación y permite cancelar', async ({ page }) => {
      const writes = await openAs(page, '/calendario', { signedIn: true });
      const card = page
        .locator('app-module-detail-card')
        .filter({ hasText: 'Primeros auxilios' });

      await card.getByRole('button', { name: 'Inscribirme' }).click();
      expect(writes).toEqual([]);
      await page.getByRole('dialog').getByRole('button', { name: 'Confirmar inscripción' }).click();

      await card.getByTestId('cancel-enrollment').getByRole('button').click();
      await page.getByTestId('cancel-enrollment-confirm').getByRole('button').click();
      await expect(card.getByRole('button', { name: 'Inscribirme' })).toBeVisible();
      await expect(card.getByTestId('cancel-enrollment')).toHaveCount(0);
      expect(writes).toEqual(['POST 1', 'DELETE 1']);
    });
  });
}
