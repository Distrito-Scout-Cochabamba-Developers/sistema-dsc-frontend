import { bookletStep, homeSteps } from './home-step';
import type { HomeBooklet, HomeBooklets, HomeKeyDate, HomeTask } from './home.models';

const THIRD: HomeKeyDate = { date: '2027-02-15', status: 'UPCOMING', overdue: false };
const SECOND: HomeKeyDate = { date: '2026-06-15', status: 'MET', overdue: false };
const TASK: HomeTask = {
  id: 'advisory-requests',
  text: '1 solicitud',
  path: '/formacion/asesorias',
};

const BOOKLET: HomeBooklet = {
  id: 2,
  levelCode: 'IM_I_II',
  levelName: 'Insignia de Madera I-II',
  status: 'IN_PROGRESS',
  advisory: { status: 'ACCEPTED', advisor: { fullName: 'Daniel Vargas' } },
  reviewer: { fullName: 'Jorge Revollo' },
  keyDates: { secondSubmission: SECOND, thirdSubmission: THIRD },
  nextSubmission: { number: 3, version: 1 },
  submissions: [
    { number: 1, version: 1, status: 'OBSERVED' },
    { number: 2, version: 1, status: 'APPROVED' },
  ],
};

describe('bookletStep', () => {
  it('con un envío por hacer indica su fecha límite y lleva a los envíos', () => {
    const step = bookletStep(BOOKLET);
    expect(step.id).toBe('next-submission');
    expect(step.deadline).toBe(THIRD);
    expect(step.action?.path).toBe('/formacion/cuadernillo/2/envios');
  });

  it('usa la fecha del segundo envío cuando es el que sigue', () => {
    expect(bookletStep({ ...BOOKLET, nextSubmission: { number: 2, version: 1 } }).deadline).toBe(
      SECOND,
    );
  });

  it('el primer envío no tiene fecha límite', () => {
    const step = bookletStep({
      ...BOOKLET,
      keyDates: null,
      nextSubmission: { number: 1, version: 1 },
    });
    expect(step.deadline).toBeNull();
  });

  it.each([
    ['REQUESTED', 'awaiting-advisor'],
    ['REJECTED', 'choose-advisor'],
    ['TERMINATED', 'choose-advisor'],
    ['CANCELLED', 'choose-advisor'],
  ] as const)('con el vínculo %s el paso es %s', (status, id) => {
    const advisory = { status, advisor: { fullName: 'Daniel Vargas' } };
    expect(bookletStep({ ...BOOKLET, advisory }).id).toBe(id);
  });

  it('sin asesor pide elegir uno', () => {
    expect(bookletStep({ ...BOOKLET, advisory: null }).id).toBe('choose-advisor');
  });

  it.each([
    ['BRANCH_MISSING', 'register-branch'],
    ['BRANCH_UPDATE_PENDING', 'update-branch'],
  ] as const)('con el impedimento %s pide resolver la rama antes del primer envío', (submissionBlocker, id) => {
    const step = bookletStep({
      ...BOOKLET,
      keyDates: null,
      submissions: [],
      nextSubmission: { number: 1, version: 1 },
      submissionBlocker,
    });
    expect(step.id).toBe(id);
    expect(step.action?.path).toBe('/perfil/historial');
  });

  it('sin asesor pide elegirlo aunque también falte la rama', () => {
    const step = bookletStep({ ...BOOKLET, advisory: null, submissionBlocker: 'BRANCH_MISSING' });
    expect(step.id).toBe('choose-advisor');
  });

  it('distingue un envío en revisión y un tercer envío aprobado', () => {
    const submissions = [{ number: 1, version: 1, status: 'UNDER_REVIEW' }] as const;
    expect(bookletStep({ ...BOOKLET, nextSubmission: null, submissions }).id).toBe('under-review');
    expect(bookletStep({ ...BOOKLET, status: 'THIRD_SUBMISSION_APPROVED' }).id).toBe(
      'awaiting-confirmation',
    );
  });
});

describe('homeSteps', () => {
  const start = { canStart: true, levelName: 'Insignia de Madera I-II' };
  const ids = (mine: HomeBooklets, tasks: readonly HomeTask[]) =>
    homeSteps(mine, tasks).map(({ id }) => id);

  const observedThird: HomeBooklet = {
    ...BOOKLET,
    nextSubmission: { number: 3, version: 2 },
    submissions: [...BOOKLET.submissions, { number: 3, version: 1, status: 'OBSERVED' }],
  };
  const inReview: HomeBooklet = {
    ...BOOKLET,
    id: 7,
    levelName: 'Insignia de Madera III',
    nextSubmission: null,
    submissions: [{ number: 1, version: 1, status: 'UNDER_REVIEW' }],
  };
  const requested: HomeBooklet = {
    ...inReview,
    status: 'AWAITING_ADVISOR',
    advisory: { status: 'REQUESTED', advisor: { fullName: 'Daniel Vargas' } },
    submissions: [],
  };
  const withoutAdvisor: HomeBooklet = { ...requested, advisory: null };
  const approvedThird: HomeBooklet = {
    ...BOOKLET,
    nextSubmission: null,
    status: 'THIRD_SUBMISSION_APPROVED',
  };

  it('prioriza el cuadernillo abierto sobre las tareas', () => {
    expect(homeSteps({ start, booklets: [BOOKLET] }, [TASK])).toEqual([bookletStep(BOOKLET)]);
  });

  it('prioriza las tareas sobre iniciar un cuadernillo e ignora los cerrados', () => {
    const booklets = [{ ...BOOKLET, status: 'NOT_APPROVED' as const }];
    expect(ids({ start, booklets }, [TASK])).toEqual([TASK.id]);
    expect(ids({ start, booklets }, [])).toEqual(['start-booklet']);
  });

  it('sin nada que hacer no ofrece acción', () => {
    expect(homeSteps(null, []).map(({ action }) => action)).toEqual([null]);
  });

  it.each([
    ['tercer envío observado y otro en revisión', [inReview, observedThird], [2, 7]],
    ['tercer envío observado y otro que espera asesor', [requested, observedThird], [2, 7]],
    ['nivel por confirmar y otro sin asesor', [approvedThird, withoutAdvisor], [7, 2]],
    ['dos que requieren acción conservan su orden', [withoutAdvisor, observedThird], [7, 2]],
    ['dos que esperan conservan su orden', [inReview, approvedThird], [7, 2]],
  ] as const)('con dos abiertos pone primero el que requiere acción: %s', (_, booklets, expected) => {
    const steps = homeSteps({ start, booklets }, [TASK]);
    expect(steps.map(({ booklet }) => booklet?.id)).toEqual(expected);
  });

  it('con dos abiertos cada paso indica su nivel y enlaza a su cuadernillo', () => {
    const steps = homeSteps({ start, booklets: [withoutAdvisor, observedThird] }, []);
    expect(steps.map(({ booklet }) => booklet?.levelName)).toEqual([
      'Insignia de Madera III',
      'Insignia de Madera I-II',
    ]);
    expect(steps[0]!.action).toMatchObject({
      path: '/formacion/cuadernillo',
      queryParams: { cuadernillo: 7 },
    });
    expect(steps[1]!.action?.path).toBe('/formacion/cuadernillo/2/envios');
  });

  it('un cuadernillo cerrado no cuenta como segundo abierto', () => {
    const closed = { ...inReview, status: 'LEVEL_CONFIRMED' as const };
    expect(homeSteps({ start, booklets: [closed, observedThird] }, [])).toEqual([
      bookletStep(observedThird),
    ]);
  });
});
