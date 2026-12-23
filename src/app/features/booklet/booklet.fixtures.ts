import type { AdvisoryDto, BookletDto, KeyDateDto } from './booklet.models';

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
