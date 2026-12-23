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

const FIRST_SUBMISSION_GUIDE: readonly string[] = [
  'Plan personal de formación.',
  'Entrevistas 1 y 2.',
  'Ciclo de programa completo.',
  'Módulos de formación cursados.',
  'Informes del Asesor Personal de Formación.',
];

const FIRST_SUBMISSION_GUIDE_IM_III: readonly string[] = [
  'Primer ciclo de programa evaluado.',
  'Segundo ciclo de programa planificado.',
];

/**
 * Contenido esperado de un envío según el procedimiento. Es orientativo: el sistema no lo valida.
 *
 * @param levelCode - Nivel del cuadernillo (`IM I-II` o `IM III`).
 * @param number - Número del envío (1 o 2).
 * @param version - Versión; desde la 2 es un reenvío con correcciones.
 * @returns Lista de contenidos, en orden.
 */
export function submissionGuide(
  levelCode: string,
  number: number,
  version: number,
): readonly string[] {
  if (number === 1) {
    return levelCode === IM_III ? FIRST_SUBMISSION_GUIDE_IM_III : FIRST_SUBMISSION_GUIDE;
  }
  const guide = [
    'Correcciones del primer envío.',
    ...(levelCode === IM_III
      ? ['Segundo ciclo de programa evaluado, con sus anexos.', 'Entrevista 3, hecha después del segundo ciclo.']
      : ['Ciclo de programa evaluado, con sus anexos.', 'Entrevista 3.']),
  ];
  return version > 1
    ? [`Correcciones a las observaciones de la versión ${version - 1}.`, ...guide]
    : guide;
}
