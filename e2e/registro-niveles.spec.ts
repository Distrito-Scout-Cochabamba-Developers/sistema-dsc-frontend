/**
 * E2E de la historia 3.1 sin recorrido propio en la interfaz: permisos, retiro repetido, invitación o
 * solicitud pendiente y módulos voluntarios liberados. Siempre por el endpoint de retiro, sin SQL.
 *
 * Mismos prerrequisitos que `registro-niveles.mobile.spec.ts`. El escenario 11 confirma un cuadernillo
 * de `demo.lote*` por ejecución: con la demo recién cargada se puede repetir cinco veces.
 */
import { expect, test } from '@playwright/test';

import { DEMO_PASSWORD, expectNoHorizontalOverflow, signIn } from './support';
import { ApiUser, expectProblem } from './training-levels.api';

/** Distinto del que usa la prueba móvil: los dos perfiles corren a la vez. */
const LEADER = { ci: '99001017', username: 'demo.faltantes' };
const MANAGER = 'responsable.formacion';
const COORDINATOR = 'daniel.vargas';
const SECRETARY = 'maricel.rocha';
/** Cuentas de los dirigentes con un cuadernillo por confirmar en la demo. */
const BATCH_USERS: Readonly<Record<string, string>> = {
  'Alba Cruz': 'demo.lote1',
  'Diego Soto': 'demo.lote2',
  'Elena Valle': 'demo.lote3',
  'Hugo Lara': 'demo.lote4',
  'Iris Reyes': 'demo.lote5',
};
const FORBIDDEN = 'urn:dsc:authorization:forbidden';

interface StatusChange {
  readonly status: string;
  readonly reason: string | null;
}

interface Process {
  readonly id: number;
  readonly status: string;
  readonly changes: readonly StatusChange[];
}

interface Booklet {
  readonly id: number;
  readonly status: string;
  readonly levelCode: string;
  readonly advisory: Process | null;
}

test.describe('Registro y retiro de niveles contra la API real', () => {
  test.skip(!DEMO_PASSWORD, 'Define E2E_DEMO_PASSWORD.');

  let manager: ApiUser;
  let leaderId: number;

  test.beforeEach(async ({ request }) => {
    manager = await ApiUser.signIn(request, MANAGER);
    leaderId = await manager.personIdOf(LEADER.ci);
  });

  test.afterEach(() => manager.resetLevels(leaderId));

  test('escenarios 3 y 8: la Secretaría Distrital no registra ni retira', async ({ request }) => {
    const [level] = await manager.resetLevels(leaderId, 'IM III');
    const secretary = await ApiUser.signIn(request, SECRETARY);

    await expectProblem(
      await secretary.post(`leaders/${leaderId}/training-levels`, {
        levelCode: 'IM I-II',
        grantedOn: '2024-05-10',
      }),
      403,
      FORBIDDEN,
    );
    await expectProblem(
      await secretary.post(`leaders/${leaderId}/training-levels/${level!.id}/withdrawal`, {
        reason: 'Sin permiso',
      }),
      403,
      FORBIDDEN,
    );

    const current = (await manager.levelsOf(leaderId)).filter((item) => item.current);
    expect(current.map((item) => item.levelCode)).toEqual(['IM III']);
  });

  test('escenarios 5 y 6: sin motivo se rechaza; con motivo deja de ser elegible', async ({
    request,
  }) => {
    const [level] = await manager.resetLevels(leaderId, 'IM III', 'ASESOR_PERSONAL_FORMACION');
    const coordinator = await ApiUser.signIn(request, COORDINATOR);
    const isCandidate = async (): Promise<boolean> =>
      (await manager.get<{ personId: number }[]>('review-commission/candidates')).some(
        ({ personId }) => personId === leaderId,
      );
    expect(await isCandidate()).toBe(true);

    await expectProblem(
      await coordinator.post(`leaders/${leaderId}/training-levels/${level!.id}/withdrawal`, {
        reason: ' ',
      }),
      400,
      'urn:dsc:training-level:withdrawal-reason-required',
    );
    expect(await isCandidate()).toBe(true);

    await coordinator.withdraw(leaderId, level!.id, 'Registrado por error');
    expect(await isCandidate()).toBe(false);
    await expectProblem(
      await manager.post('review-commission/invitations', { personId: leaderId }),
      400,
      'urn:dsc:review-commission:invitee-not-eligible',
    );
  });

  test('escenario 7: con la lista desactualizada, el segundo retiro se rechaza y queda el primero', async ({
    page,
    request,
  }) => {
    const [level] = await manager.resetLevels(leaderId, 'IM III');
    await signIn(page, MANAGER, DEMO_PASSWORD!, `/formacion/dirigentes/${leaderId}/niveles`);
    await page.getByTestId('withdraw-level').getByRole('button').click();
    await page.getByRole('dialog').getByRole('textbox').fill('Segundo motivo');
    const coordinator = await ApiUser.signIn(request, COORDINATOR);
    const firstReason = `Primer motivo (${Date.now()})`;
    const first = await coordinator.withdraw(leaderId, level!.id, firstReason);

    await page.getByTestId('reason-dialog-confirm').getByRole('button').click();

    await expect(page.getByTestId('toast')).toHaveAttribute('data-kind', 'error');
    await expect(page.getByTestId('withdraw-level')).toHaveCount(0);
    await expect(page.getByTestId('level-withdrawal').filter({ hasText: firstReason })).toHaveCount(
      1,
    );
    await expectNoHorizontalOverflow(page);
    await expectProblem(
      await manager.post(`leaders/${leaderId}/training-levels/${level!.id}/withdrawal`, {
        reason: 'Segundo motivo',
      }),
      409,
      'urn:dsc:training-level:already-withdrawn',
    );
    expect((await manager.levelsOf(leaderId)).find(({ id }) => id === level!.id)).toEqual(first);
  });

  test('escenario 10: la invitación a la Comisión Revisora queda cancelada al aceptarla', async ({
    request,
  }) => {
    const [level] = await manager.resetLevels(leaderId, 'IM III', 'ASESOR_PERSONAL_FORMACION');
    const invitation = await manager.postOk<Process>(
      'review-commission/invitations',
      { personId: leaderId },
      201,
    );
    await manager.withdraw(leaderId, level!.id, 'Registrado por error');
    const owner = await ApiUser.signIn(request, LEADER.username);

    const response = await owner.post(`review-commission/invitations/${invitation.id}/accept`);

    await expectProblem(response, 409, 'urn:dsc:review-commission:invitation-cancelled');
    expectOnlyImIIINamed((await response.json()).detail);
    const members = await manager.get<Process[]>('review-commission/members');
    expectCancelledOnlyForImIII(members.find(({ id }) => id === invitation.id)!);
  });

  test('escenario 10: la solicitud de asesoría queda cancelada al aceptarla', async ({
    request,
  }) => {
    const [level] = await manager.resetLevels(leaderId, 'IM III', 'ASESOR_PERSONAL_FORMACION');
    const requester = await ApiUser.signIn(request, 'demo.sin.asesor');
    const booklet = await activeBooklet(requester);
    const advisory = await requester.postOk<Process>(
      `booklets/${booklet.id}/advisories`,
      { advisorPersonId: leaderId },
      201,
    );
    await manager.withdraw(leaderId, level!.id, 'Registrado por error');
    const owner = await ApiUser.signIn(request, LEADER.username);

    const response = await owner.post(`advisories/${advisory.id}/accept`);

    await expectProblem(response, 409, 'urn:dsc:advisory:cancelled');
    expectOnlyImIIINamed((await response.json()).detail);
    const after = await activeBooklet(requester);
    expect(after.status).toBe('AWAITING_ADVISOR');
    expectCancelledOnlyForImIII(after.advisory!);
  });

  test('escenario 11: al retirar el nivel, sus módulos voluntarios vuelven a ser presentables para otro nivel', async ({
    request,
  }) => {
    const [pending] = await manager.get<
      {
        bookletId: number;
        leader: { personId: number; fullName: string };
        levelCode: string;
        moduleCheck: { modules: { moduleId: number; kind: string }[] };
      }[]
    >('level-confirmations/pending');
    expect(pending, 'la demo debe tener un cuadernillo por confirmar').toBeDefined();
    const personId = pending!.leader.personId;
    const voluntary = pending!.moduleCheck.modules
      .filter(({ kind }) => kind === 'VOLUNTARY')
      .map(({ moduleId }) => moduleId);
    await manager.postOk('level-confirmations', {
      decisions: [{ bookletId: pending!.bookletId, decision: 'CONFIRM' }],
    });

    const leader = await ApiUser.signIn(request, BATCH_USERS[pending!.leader.fullName]!);
    const [advisorPerson] = await leader.get<{ personId: number }[]>(
      'training-advisors?search=Julia',
    );
    const next = await leader.postOk<Booklet>(
      'me/booklets',
      { advisorPersonId: advisorPerson!.personId },
      201,
    );
    expect(next.levelCode).toBe('IM III');
    const advisor = await ApiUser.signIn(request, 'demo.asesora');
    await advisor.postOk(`advisories/${next.advisory!.id}/accept`);
    const presentable = async (): Promise<number[]> =>
      (
        await advisor.get<{ modules: { moduleId: number }[] }>(
          `booklets/${next.id}/presentable-modules`,
        )
      ).modules.map(({ moduleId }) => moduleId);
    const whileCurrent = await presentable();
    expect(voluntary.length).toBeGreaterThan(0);
    expect(whileCurrent.filter((moduleId) => voluntary.includes(moduleId))).toEqual([]);

    const confirmed = (await manager.levelsOf(personId)).find(
      ({ levelCode, current }) => current && levelCode === pending!.levelCode,
    )!;
    expect(confirmed.origin).toBe('LEVEL_CONFIRMATION');
    await manager.withdraw(personId, confirmed.id, 'Confirmado por error');

    expect(await presentable()).toEqual(expect.arrayContaining(voluntary));
  });
});

async function activeBooklet(leader: ApiUser): Promise<Booklet> {
  const { booklets } = await leader.get<{ booklets: Booklet[] }>('me/booklets');
  return booklets[0]!;
}

/** Solo se retiró IM III: el aviso no debe culpar al otro nivel que se exige. */
function expectOnlyImIIINamed(message: string | null): void {
  expect(message).toContain('IM III');
  expect(message).not.toContain('Asesor Personal de Formación');
}

function expectCancelledOnlyForImIII({ status, changes }: Process): void {
  expect(status).toBe('CANCELLED');
  expect(changes.at(-1)!.status).toBe('CANCELLED');
  expectOnlyImIIINamed(changes.at(-1)!.reason);
}
