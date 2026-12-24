import type {
  AdvisoryDto,
  BookletDetailDto,
  BookletDto,
  BookletReviewAssignmentDto,
  BookletTrackingDto,
  KeyDateDto,
  ModuleCheckDto,
  PendingLevelConfirmationDto,
  ReviewAssignmentDto,
  SubmissionDto,
  TrackingItemDto,
  TrackingOptionsDto,
} from './booklet.models';

const LEADER = { personId: 42, fullName: 'Ana Rojas' };

/** Solicitud de asesoría pendiente de respuesta (datos de prueba del contrato). */
export const REQUESTED_ADVISORY: AdvisoryDto = {
  id: 90,
  bookletId: 5,
  bookletStatus: 'AWAITING_ADVISOR',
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
  bookletStatus: 'IN_PROGRESS',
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

/** Solicitud cancelada porque el asesor ya no era elegible al aceptarla (datos de prueba del contrato). */
export const CANCELLED_ADVISORY: AdvisoryDto = {
  ...REQUESTED_ADVISORY,
  id: 93,
  status: 'CANCELLED',
  changes: [
    ...REQUESTED_ADVISORY.changes,
    {
      status: 'CANCELLED',
      changedBy: REQUESTED_ADVISORY.advisor,
      changedAt: '2026-12-21T18:00:00Z',
      reason: 'Ya no tenía los niveles requeridos',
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

/** Módulos presentables que cumplen el requisito del nivel (datos de prueba del contrato). */
export const PRESENTABLE_CHECK: ModuleCheckDto = {
  asOf: '2027-11-20',
  levelCode: 'IM I-II',
  requirement: { minMandatory: 1, total: 2 },
  modules: [
    { moduleId: 10, name: 'Método Scout', kind: 'MANDATORY', approvalDate: '2027-05-10' },
    { moduleId: 11, name: 'Campismo', kind: 'VOLUNTARY', approvalDate: '2027-06-15' },
  ],
  mandatoryCount: 1,
  totalCount: 2,
  meetsRequirement: true,
};

/** Cotejo de un envío al que le falta un módulo voluntario (historia 150, escenario 2). */
export const INSUFFICIENT_CHECK: ModuleCheckDto = {
  ...PRESENTABLE_CHECK,
  modules: PRESENTABLE_CHECK.modules.slice(0, 1),
  totalCount: 1,
  meetsRequirement: false,
};

/** Cuadernillo con el segundo envío aprobado y el tercero habilitado (datos de prueba). */
export const THIRD_ENABLED_BOOKLET: BookletDto = {
  ...SUBMITTED_BOOKLET,
  nextSubmission: { number: 3, version: 1, available: true },
  submissions: [
    { number: 1, version: 1, status: 'OBSERVED' },
    { number: 2, version: 1, status: 'APPROVED' },
  ],
};

/** Tercer envío en revisión con su cotejo guardado (datos de prueba del contrato). */
export const THIRD_SUBMISSION: SubmissionDto = {
  ...FIRST_SUBMISSION,
  id: 303,
  number: 3,
  status: 'UNDER_REVIEW',
  submittedAt: '2027-11-20T15:00:00Z',
  files: [{ id: 4, fileId: 504, kind: 'BOOKLET', name: 'tercero.pdf', sizeBytes: 1_048_576 }],
  review: null,
  moduleCheck: PRESENTABLE_CHECK,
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

/** Fila del panel de seguimiento con revisión vencida (16 días). */
export const TRACKING_ITEM_REVIEW_OVERDUE: TrackingItemDto = {
  id: 5,
  leader: LEADER,
  levelCode: 'IM I-II',
  levelName: 'Insignia de Madera I-II',
  branch: { code: 'CUBS', name: 'Lobatos' },
  scoutGroup: { id: 10, name: 'La Salle' },
  advisor: { personId: 7, fullName: 'Luis Paz' },
  reviewer: { personId: 11, fullName: 'Rita Paz' },
  status: 'IN_PROGRESS',
  startedAt: '2026-12-20T14:00:00Z',
  currentSubmission: {
    id: 300,
    number: 1,
    version: 1,
    status: 'UNDER_REVIEW',
    submittedAt: '2027-02-04T15:00:00Z',
    daysSinceSubmission: 16,
  },
  keyDates: {
    startDate: '2027-01-30',
    cycleEnd: keyDate('2027-04-17', 'UPCOMING'),
    secondSubmission: keyDate('2027-05-08', 'DUE_SOON'),
    thirdSubmission: keyDate('2028-01-30', 'UPCOMING'),
  },
  alerts: ['REVIEW_OVERDUE'],
};

/** Fila del panel de seguimiento de Rovers con fecha clave vencida y sin revisor. */
export const TRACKING_ITEM_ROVERS: TrackingItemDto = {
  id: 8,
  leader: { personId: 60, fullName: 'Marco Díaz' },
  levelCode: 'IM III',
  levelName: 'Insignia de Madera III',
  branch: { code: 'ROVERS', name: 'Rovers' },
  scoutGroup: { id: 12, name: 'Tunari' },
  advisor: { personId: 15, fullName: 'Elena Vargas' },
  reviewer: null,
  status: 'IN_PROGRESS',
  startedAt: '2026-11-10T14:00:00Z',
  currentSubmission: {
    id: 310,
    number: 2,
    version: 2,
    status: 'OBSERVED',
    submittedAt: '2027-02-19T12:00:00Z',
    daysSinceSubmission: 1,
  },
  keyDates: {
    startDate: '2026-11-15',
    cycleEnd: keyDate('2027-02-01', 'MET'),
    secondSubmission: keyDate('2027-02-10', 'OVERDUE', true),
    thirdSubmission: keyDate('2027-11-15', 'UPCOMING'),
  },
  alerts: ['KEY_DATE_OVERDUE', 'NO_REVIEWER'],
};

/** Fila del panel de seguimiento a la espera de Asesor Personal de Formación. */
export const TRACKING_ITEM_NO_ADVISOR: TrackingItemDto = {
  id: 9,
  leader: { personId: 72, fullName: 'Sofía Morales' },
  levelCode: 'IM I-II',
  levelName: 'Insignia de Madera I-II',
  branch: null,
  scoutGroup: { id: 10, name: 'La Salle' },
  advisor: null,
  reviewer: null,
  status: 'AWAITING_ADVISOR',
  startedAt: '2027-02-18T14:00:00Z',
  currentSubmission: null,
  keyDates: null,
  alerts: ['NO_ADVISOR'],
};

/** Opciones del panel de seguimiento sin filtros aplicados. */
export const TRACKING_OPTIONS: TrackingOptionsDto = {
  scoutGroups: [
    { id: 10, name: 'La Salle' },
    { id: 12, name: 'Tunari' },
  ],
  advisors: [
    { personId: 7, fullName: 'Luis Paz' },
    { personId: 15, fullName: 'Elena Vargas' },
  ],
  reviewers: [{ personId: 11, fullName: 'Rita Paz' }],
};

/** Respuesta completa de `GET /api/v1/booklets/tracking` para pruebas. */
export const TRACKING_RESPONSE: BookletTrackingDto = {
  items: [TRACKING_ITEM_REVIEW_OVERDUE, TRACKING_ITEM_ROVERS, TRACKING_ITEM_NO_ADVISOR],
  options: TRACKING_OPTIONS,
  reviewDays: 14,
};

/** Historial de asignaciones de revisor del cuadernillo 5 para pruebas del detalle. */
export const DETAIL_REVIEW_ASSIGNMENTS: readonly BookletReviewAssignmentDto[] = [
  {
    id: 400,
    reviewer: { personId: 20, fullName: 'Jorge Salazar' },
    status: 'REPLACED',
    assignedAt: '2027-02-20T15:05:00Z',
    changes: [
      {
        status: 'PENDING',
        changedBy: null,
        changedAt: '2027-02-20T15:05:00Z',
      },
      {
        status: 'REPLACED',
        changedBy: { personId: 1, fullName: 'Carlos Méndez' },
        changedAt: '2027-02-25T11:00:00Z',
        reason: 'Revisor sin disponibilidad',
      },
    ],
  },
  {
    id: 401,
    reviewer: { personId: 11, fullName: 'Rita Paz' },
    status: 'ACCEPTED',
    assignedAt: '2027-02-25T11:00:00Z',
    changes: [
      {
        status: 'PENDING',
        changedBy: { personId: 1, fullName: 'Carlos Méndez' },
        changedAt: '2027-02-25T11:00:00Z',
        reason: 'Reasignación manual',
      },
      {
        status: 'ACCEPTED',
        changedBy: { personId: 11, fullName: 'Rita Paz' },
        changedAt: '2027-02-26T09:30:00Z',
      },
    ],
  },
];

/** Detalle completo de un cuadernillo activo (datos de prueba del contrato). */
export const BOOKLET_DETAIL: BookletDetailDto = {
  booklet: SUBMITTED_BOOKLET,
  submissions: [FIRST_SUBMISSION, SECOND_SUBMISSION],
  advisories: [TERMINATED_ADVISORY, ACCEPTED_ADVISORY],
  reviewAssignments: DETAIL_REVIEW_ASSIGNMENTS,
};

/** Detalle de un cuadernillo cerrado como no aprobado (datos de prueba del contrato). */
export const CLOSED_NOT_APPROVED_BOOKLET_DETAIL: BookletDetailDto = {
  ...BOOKLET_DETAIL,
  booklet: {
    ...SUBMITTED_BOOKLET,
    status: 'NOT_APPROVED',
    reviewer: null,
    nextSubmission: null,
    closure: {
      status: 'NOT_APPROVED',
      reason: 'Venció el plazo máximo sin concluir la práctica supervisada.',
      closedBy: { personId: 1, fullName: 'Carlos Méndez' },
      closedAt: '2028-02-15T18:00:00Z',
    },
  },
};

/** Detalle de un cuadernillo cerrado con nivel confirmado (datos de prueba del contrato). */
export const CLOSED_CONFIRMED_BOOKLET_DETAIL: BookletDetailDto = {
  ...BOOKLET_DETAIL,
  booklet: {
    ...SUBMITTED_BOOKLET,
    status: 'LEVEL_CONFIRMED',
    nextSubmission: null,
    closure: {
      status: 'LEVEL_CONFIRMED',
      closedBy: { personId: 1, fullName: 'Carlos Méndez' },
      closedAt: '2028-01-20T16:00:00Z',
    },
  },
};

/** Cinco cuadernillos pendientes de confirmación de nivel (historia 152, escenario 1). */
export const PENDING_LEVEL_CONFIRMATIONS: readonly PendingLevelConfirmationDto[] = [
  {
    bookletId: 101,
    leader: LEADER,
    levelCode: 'IM I-II',
    levelName: 'Insignia de Madera I-II',
    branch: { code: 'CUBS', name: 'Lobatos' },
    scoutGroup: 'La Salle',
    advisor: { personId: 7, fullName: 'Luis Paz' },
    approvedAt: '2027-11-25T15:00:00Z',
    moduleCheck: PRESENTABLE_CHECK,
  },
  {
    bookletId: 102,
    leader: { personId: 60, fullName: 'Marco Díaz' },
    levelCode: 'IM III',
    levelName: 'Insignia de Madera III',
    branch: { code: 'ROVERS', name: 'Rovers' },
    scoutGroup: 'Tunari',
    advisor: { personId: 15, fullName: 'Elena Vargas' },
    approvedAt: '2027-11-26T16:30:00Z',
    moduleCheck: { ...INSUFFICIENT_CHECK, levelCode: 'IM III' },
  },
  {
    bookletId: 103,
    leader: { personId: 72, fullName: 'Sofía Morales' },
    levelCode: 'IM I-II',
    levelName: 'Insignia de Madera I-II',
    branch: { code: 'SCOUTS', name: 'Exploradores' },
    scoutGroup: null,
    advisor: null,
    approvedAt: '2027-11-27T14:00:00Z',
    moduleCheck: {
      ...PRESENTABLE_CHECK,
      requirement: null,
      meetsRequirement: null,
    },
  },
  {
    bookletId: 104,
    leader: { personId: 75, fullName: 'Diego Castro' },
    levelCode: 'IM I-II',
    levelName: 'Insignia de Madera I-II',
    branch: { code: 'VENTURERS', name: 'Pioneros' },
    scoutGroup: 'San Agustín',
    advisor: { personId: 7, fullName: 'Luis Paz' },
    approvedAt: '2027-11-28T18:00:00Z',
    moduleCheck: PRESENTABLE_CHECK,
  },
  {
    bookletId: 105,
    leader: { personId: 80, fullName: 'Lucía Vega' },
    levelCode: 'IM III',
    levelName: 'Insignia de Madera III',
    branch: { code: 'CUBS', name: 'Lobatos' },
    scoutGroup: 'La Salle',
    advisor: { personId: 15, fullName: 'Elena Vargas' },
    approvedAt: '2027-11-29T12:00:00Z',
    moduleCheck: { ...PRESENTABLE_CHECK, levelCode: 'IM III' },
  },
];
