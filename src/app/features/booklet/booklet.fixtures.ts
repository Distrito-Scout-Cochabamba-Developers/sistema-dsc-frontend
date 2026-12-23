import type {
  AdvisoryDto,
  BookletDto,
  KeyDateDto,
  ReviewAssignmentDto,
  SubmissionDto,
} from './booklet.models';

const LEADER = { personId: 42, fullName: 'Ana Rojas' };

/** Solicitud de asesoría pendiente de respuesta (datos de prueba del contrato). */
export const REQUESTED_ADVISORY: AdvisoryDto = {
  id: 90,
  bookletId: 5,
  leader: LEADER,
  advisor: { personId: 7, fullName: 'Luis Paz' },
  levelCode: 'IM I-II',
  status: 'REQUESTED',
  requestedAt: '2026-12-20T14:00:00Z',
  changes: [{ status: 'REQUESTED', changedBy: LEADER, changedAt: '2026-12-20T14:00:00Z' }],
};

/** Vínculo de asesoría aceptado (datos de prueba del contrato). */
export const ACCEPTED_ADVISORY: AdvisoryDto = {
  ...REQUESTED_ADVISORY,
  status: 'ACCEPTED',
  changes: [
    ...REQUESTED_ADVISORY.changes,
    {
      status: 'ACCEPTED',
      changedBy: REQUESTED_ADVISORY.advisor,
      changedAt: '2026-12-21T16:30:00Z',
    },
  ],
};

/** Solicitud de asesoría rechazada por el asesor (datos de prueba del contrato). */
export const REJECTED_ADVISORY: AdvisoryDto = {
  ...REQUESTED_ADVISORY,
  id: 91,
  status: 'REJECTED',
  changes: [
    ...REQUESTED_ADVISORY.changes,
    {
      status: 'REJECTED',
      changedBy: REQUESTED_ADVISORY.advisor,
      changedAt: '2026-12-21T18:00:00Z',
    },
  ],
};

/** Vínculo de asesoría terminado con motivo (datos de prueba del contrato). */
export const TERMINATED_ADVISORY: AdvisoryDto = {
  ...ACCEPTED_ADVISORY,
  id: 92,
  status: 'TERMINATED',
  changes: [
    ...ACCEPTED_ADVISORY.changes,
    {
      status: 'TERMINATED',
      changedBy: LEADER,
      changedAt: '2026-12-22T15:00:00Z',
      reason: 'Cambio de disponibilidad',
    },
  ],
};

/** Cuadernillo IM I-II recién iniciado, sin rama ni envíos (datos de prueba del contrato). */
export const NEW_BOOKLET: BookletDto = {
  id: 5,
  leader: LEADER,
  levelCode: 'IM I-II',
  levelName: 'Insignia de Madera I-II',
  status: 'AWAITING_ADVISOR',
  startedAt: '2026-12-20T14:00:00Z',
  branchUpdatePending: false,
  advisory: REQUESTED_ADVISORY,
  deadlineRules: {
    deadlineMeeting: 6,
    roversDeadlineMeeting: 8,
    meetingsPerCycle: 12,
    cycles: 1,
    secondSubmissionDays: 21,
    thirdSubmissionYears: 1,
  },
  submissions: [],
};

/**
 * Construye una fecha clave de prueba.
 *
 * @param date - Fecha `yyyy-MM-dd`.
 * @param status - Estado; por defecto próxima.
 * @param overdue - Si venció; por defecto según el estado.
 */
export function keyDate(
  date: string,
  status: KeyDateDto['status'] = 'UPCOMING',
  overdue = status === 'OVERDUE',
): KeyDateDto {
  return { date, status, overdue };
}

/** Cuadernillo de Lobatos con el primer envío observado (historia 69, escenario 1). */
export const SUBMITTED_BOOKLET: BookletDto = {
  ...NEW_BOOKLET,
  status: 'IN_PROGRESS',
  branch: { code: 'LOBATOS', name: 'Lobatos' },
  advisory: { ...REQUESTED_ADVISORY, status: 'ACCEPTED' },
  reviewer: { personId: 11, fullName: 'Rita Paz' },
  deadlineRules: { ...NEW_BOOKLET.deadlineRules, roversDeadlineMeeting: null },
  keyDates: {
    startDate: '2027-01-30',
    cycleEnd: keyDate('2027-04-17', 'MET'),
    secondSubmission: keyDate('2027-05-08', 'DUE_SOON'),
    thirdSubmission: keyDate('2028-01-30'),
  },
  nextSubmission: { number: 2, version: 1, available: true },
  submissions: [{ number: 1, version: 1, status: 'OBSERVED' }],
};

/** Cuadernillo listo para el primer envío: vínculo aceptado y rama actual (datos de prueba). */
export const READY_BOOKLET: BookletDto = {
  ...NEW_BOOKLET,
  status: 'IN_PROGRESS',
  advisory: ACCEPTED_ADVISORY,
  leaderCurrentBranch: { code: 'CUBS', name: 'Lobatos' },
  nextSubmission: { number: 1, version: 1, available: true },
};

/** Primer envío observado, con una observación en el Excel (datos de prueba del contrato). */
export const FIRST_SUBMISSION: SubmissionDto = {
  id: 300,
  bookletId: 5,
  number: 1,
  version: 1,
  status: 'OBSERVED',
  submittedAt: '2027-02-20T15:00:00Z',
  submittedBy: ACCEPTED_ADVISORY.advisor,
  isLate: false,
  files: [
    { id: 1, fileId: 501, kind: 'BOOKLET', name: 'cuadernillo.pdf', sizeBytes: 2_097_152 },
    {
      id: 2,
      fileId: 502,
      kind: 'PROGRAM_CYCLE',
      name: 'ciclo.xlsx',
      sizeBytes: 40_960,
      observation: 'Falta la evaluación de la tercera reunión.',
    },
  ],
  review: {
    result: 'OBSERVED',
    reviewer: { personId: 11, fullName: 'Rita Paz' },
    finishedAt: '2027-03-01T15:00:00Z',
  },
};

/** Segundo envío observado y fuera de plazo (datos de prueba del contrato). */
export const SECOND_SUBMISSION: SubmissionDto = {
  ...FIRST_SUBMISSION,
  id: 301,
  number: 2,
  submittedAt: '2027-05-20T15:00:00Z',
  isLate: true,
  files: [{ id: 3, fileId: 503, kind: 'BOOKLET', name: 'segundo.pdf', sizeBytes: 1_048_576 }],
};

/** Asignación de revisor pendiente de aceptación (datos de prueba del contrato). */
export const PENDING_REVIEW_ASSIGNMENT: ReviewAssignmentDto = {
  id: 400,
  booklet: {
    id: 5,
    leader: LEADER,
    levelCode: 'IM I-II',
    branch: { code: 'CUBS', name: 'Lobatos' },
  },
  status: 'PENDING',
  assignedAt: '2027-02-20T15:05:00Z',
  pendingSubmissionId: 300,
};

/** Asignación de revisor aceptada con un envío pendiente (datos de prueba del contrato). */
export const ACCEPTED_REVIEW_ASSIGNMENT: ReviewAssignmentDto = {
  ...PENDING_REVIEW_ASSIGNMENT,
  id: 401,
  status: 'ACCEPTED',
};

/** Asignación de revisor rechazada (datos de prueba del contrato). */
export const REJECTED_REVIEW_ASSIGNMENT: ReviewAssignmentDto = {
  ...PENDING_REVIEW_ASSIGNMENT,
  id: 402,
  status: 'REJECTED',
  pendingSubmissionId: null,
};

/** Asignación de revisor reemplazada (datos de prueba del contrato). */
export const REPLACED_REVIEW_ASSIGNMENT: ReviewAssignmentDto = {
  ...PENDING_REVIEW_ASSIGNMENT,
  id: 403,
  status: 'REPLACED',
  pendingSubmissionId: null,
};
