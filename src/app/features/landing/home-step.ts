import type { HomeBooklet, HomeBooklets, HomeKeyDate, HomeStep, HomeTask } from './home.models';

const BOOKLET_PATH = '/formacion/cuadernillo';

const SUBMISSION_NAMES: Readonly<Record<number, string>> = {
  1: 'primer envío',
  2: 'segundo envío',
  3: 'tercer envío',
};

function submissionName(number: number): string {
  return SUBMISSION_NAMES[number] ?? `envío ${number}`;
}

/** Indica si el cuadernillo ya no espera nada. */
export function isClosed(booklet: HomeBooklet): boolean {
  return booklet.status === 'LEVEL_CONFIRMED' || booklet.status === 'NOT_APPROVED';
}

function deadlineOf(booklet: HomeBooklet, number: number): HomeKeyDate | null {
  if (number === 2) {
    return booklet.keyDates?.secondSubmission ?? null;
  }
  return number === 3 ? (booklet.keyDates?.thirdSubmission ?? null) : null;
}

/**
 * Siguiente paso de un cuadernillo abierto, desde el punto de vista de su dirigente.
 *
 * @param booklet - Cuadernillo abierto.
 */
export function bookletStep(booklet: HomeBooklet): HomeStep {
  const { advisory, nextSubmission } = booklet;
  const openBooklet = { label: 'Ver mi cuadernillo', path: BOOKLET_PATH };
  const openSubmissions = { label: 'Ver envíos', path: `${BOOKLET_PATH}/${booklet.id}/envios` };

  if (booklet.status === 'THIRD_SUBMISSION_APPROVED') {
    return {
      id: 'awaiting-confirmation',
      title: 'Tu tercer envío está aprobado',
      message: `Falta que se confirme tu nivel ${booklet.levelName}.`,
      action: openBooklet,
      deadline: null,
    };
  }
  if (advisory?.status === 'REQUESTED') {
    return {
      id: 'awaiting-advisor',
      title: 'Tu solicitud de asesoría espera respuesta',
      message: `${advisory.advisor.fullName} todavía no la respondió.`,
      action: openBooklet,
      deadline: null,
    };
  }
  if (advisory?.status !== 'ACCEPTED') {
    return {
      id: 'choose-advisor',
      title: 'Elige un Asesor Personal de Formación',
      message: 'Lo necesitas para continuar con los envíos de tu cuadernillo.',
      action: { label: 'Elegir asesor', path: BOOKLET_PATH },
      deadline: null,
    };
  }
  if (booklet.submissionBlocker === 'BRANCH_UPDATE_PENDING') {
    return {
      id: 'update-branch',
      title: 'Actualiza tu rama actual',
      message:
        'Tu Asesor Personal de Formación avisó que no es correcta y no puede hacer el envío.',
      action: { label: 'Ir a Mi historial de rama', path: '/perfil/historial' },
      deadline: null,
    };
  }
  if (booklet.submissionBlocker === 'BRANCH_MISSING') {
    return {
      id: 'register-branch',
      title: 'Registra tu rama actual',
      message: 'Tu Asesor Personal de Formación la necesita para hacer el primer envío.',
      action: { label: 'Ir a Mi historial de rama', path: '/perfil/historial' },
      deadline: null,
    };
  }
  const inReview = booklet.submissions.find((submission) => submission.status === 'UNDER_REVIEW');
  if (inReview) {
    return {
      id: 'under-review',
      title: `Tu ${submissionName(inReview.number)} está en revisión`,
      message: booklet.reviewer
        ? `Lo revisa ${booklet.reviewer.fullName}.`
        : 'Todavía no tiene un revisor asignado.',
      action: openSubmissions,
      deadline: null,
    };
  }
  if (nextSubmission) {
    return {
      id: 'next-submission',
      title: `Sigue el ${submissionName(nextSubmission.number)}`,
      message: `Lo hace ${advisory.advisor.fullName}, tu Asesor Personal de Formación.`,
      action: openSubmissions,
      deadline: deadlineOf(booklet, nextSubmission.number),
    };
  }
  return {
    id: 'in-progress',
    title: `Cuadernillo ${booklet.levelName} en curso`,
    message: 'Consulta el avance de tus envíos y tus fechas clave.',
    action: openBooklet,
    deadline: null,
  };
}

/**
 * Elige la acción más importante: el cuadernillo abierto, luego las tareas pendientes y, si no
 * hay ninguna, iniciar un cuadernillo.
 *
 * @param mine - Cuadernillos propios; `null` si no se conocen.
 * @param tasks - Tareas pendientes, en orden de importancia.
 */
export function homeStep(mine: HomeBooklets | null, tasks: readonly HomeTask[]): HomeStep {
  const open = mine?.booklets.find((booklet) => !isClosed(booklet));
  if (open) {
    return bookletStep(open);
  }
  const [task] = tasks;
  if (task) {
    return {
      id: task.id,
      title: `Tienes ${task.text}`,
      message: 'Es tu pendiente más importante.',
      action: { label: 'Atender ahora', path: task.path },
      deadline: null,
    };
  }
  if (mine?.start.canStart) {
    return {
      id: 'start-booklet',
      title: `Puedes iniciar el cuadernillo ${mine.start.levelName ?? ''}`.trim(),
      message: 'Empieza por elegir a tu Asesor Personal de Formación.',
      action: { label: 'Iniciar cuadernillo', path: BOOKLET_PATH },
      deadline: null,
    };
  }
  return {
    id: 'up-to-date',
    title: 'No tienes pendientes',
    message: 'Cuando algo requiera tu atención, lo verás aquí.',
    action: null,
    deadline: null,
  };
}
