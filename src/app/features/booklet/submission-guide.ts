import type { SubmissionFileKind } from './booklet.models';

/** Etiquetas visibles para cada tipo de archivo de un envío. */
export const SUBMISSION_FILE_KIND_LABELS: Readonly<Record<SubmissionFileKind, string>> = {
  BOOKLET: 'Cuadernillo',
  PROGRAM_CYCLE: 'Ciclo de programa',
  ATTACHMENT: 'Anexo',
};

const SUBMISSION_TITLES: Readonly<Record<number, string>> = {
  1: 'Primer envío',
  2: 'Segundo envío',
  3: 'Tercer envío',
};

/**
 * Nombre de un envío según su número.
 *
 * @param number - Número del envío (1 a 3).
 */
export function submissionTitle(number: number): string {
  return SUBMISSION_TITLES[number] ?? `Envío ${number}`;
}

const IM_III = 'IM III';

/** Contenido esperado en un envío. */
export interface SubmissionGuideItem {
  /** Clave estable, única dentro de una guía. */
  readonly id: string;
  /** Texto visible. */
  readonly text: string;
}

const FIRST_SUBMISSION_GUIDE: readonly SubmissionGuideItem[] = [
  { id: 'training-plan', text: 'Plan personal de formación.' },
  { id: 'interviews-1-2', text: 'Entrevistas 1 y 2.' },
  { id: 'complete-cycle', text: 'Ciclo de programa completo.' },
  { id: 'modules', text: 'Módulos de formación cursados.' },
  { id: 'advisor-reports', text: 'Informes del Asesor Personal de Formación.' },
];

const FIRST_SUBMISSION_GUIDE_IM_III: readonly SubmissionGuideItem[] = [
  { id: 'first-cycle-evaluated', text: 'Primer ciclo de programa evaluado.' },
  { id: 'second-cycle-planned', text: 'Segundo ciclo de programa planificado.' },
];

const FIRST_SUBMISSION_CORRECTIONS: SubmissionGuideItem = {
  id: 'first-submission-corrections',
  text: 'Correcciones del primer envío.',
};

const SECOND_SUBMISSION_GUIDE: readonly SubmissionGuideItem[] = [
  FIRST_SUBMISSION_CORRECTIONS,
  { id: 'cycle-evaluated', text: 'Ciclo de programa evaluado, con sus anexos.' },
  { id: 'interview-3', text: 'Entrevista 3.' },
];

const SECOND_SUBMISSION_GUIDE_IM_III: readonly SubmissionGuideItem[] = [
  FIRST_SUBMISSION_CORRECTIONS,
  { id: 'second-cycle-evaluated', text: 'Segundo ciclo de programa evaluado, con sus anexos.' },
  {
    id: 'interview-3-after-second-cycle',
    text: 'Entrevista 3, hecha después del segundo ciclo.',
  },
];

const THIRD_SUBMISSION_GUIDE: readonly SubmissionGuideItem[] = [
  { id: 'course-certificates', text: 'Certificados del curso.' },
  { id: 'modules', text: 'Certificados de los módulos.' },
  { id: 'priority-projects', text: 'Proyectos prioritarios.' },
  { id: 'district-activities', text: 'Actividades distritales.' },
];

function resubmittableGuide(levelCode: string, number: number): readonly SubmissionGuideItem[] {
  if (number === 3) {
    return THIRD_SUBMISSION_GUIDE;
  }
  return levelCode === IM_III ? SECOND_SUBMISSION_GUIDE_IM_III : SECOND_SUBMISSION_GUIDE;
}

/**
 * Contenido esperado de un envío según el procedimiento. Es orientativo: el sistema no lo valida.
 *
 * @param levelCode - Nivel del cuadernillo (`IM I-II` o `IM III`).
 * @param number - Número del envío (1 a 3).
 * @param version - Versión; desde la 2 es un reenvío con correcciones.
 * @returns Lista de contenidos, en orden.
 */
export function submissionGuide(
  levelCode: string,
  number: number,
  version: number,
): readonly SubmissionGuideItem[] {
  if (number === 1) {
    return levelCode === IM_III ? FIRST_SUBMISSION_GUIDE_IM_III : FIRST_SUBMISSION_GUIDE;
  }
  const guide = resubmittableGuide(levelCode, number);
  return version > 1
    ? [
        {
          id: 'version-corrections',
          text: `Correcciones a las observaciones de la versión ${version - 1}.`,
        },
        ...guide,
      ]
    : guide;
}
