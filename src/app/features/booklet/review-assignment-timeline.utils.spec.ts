import { reviewAssignmentsToTimelineEvents } from './review-assignment-timeline.utils';
import type { BookletReviewAssignmentDto } from './booklet.models';

describe('reviewAssignmentsToTimelineEvents', () => {
  const REPLACED_ASSIGNMENT: BookletReviewAssignmentDto = {
    id: 400,
    reviewer: { personId: 11, fullName: 'Rita Paz' },
    status: 'REPLACED',
    assignedAt: '2027-02-20T15:05:00Z',
    changes: [
      {
        status: 'PENDING',
        changedBy: null,
        changedAt: '2027-02-20T15:05:00Z',
      },
      {
        status: 'ACCEPTED',
        changedBy: { personId: 11, fullName: 'Rita Paz' },
        changedAt: '2027-02-21T10:00:00Z',
      },
      {
        status: 'REPLACED',
        changedBy: { personId: 1, fullName: 'Carlos Méndez' },
        changedAt: '2027-03-05T14:00:00Z',
        reason: 'Reasignación por viaje del revisor',
      },
    ],
  };

  it('traduce cada cambio con estado anterior, nuevo, actor y motivo', () => {
    const events = reviewAssignmentsToTimelineEvents([REPLACED_ASSIGNMENT]);

    expect(events).toHaveLength(3);
    expect(events[0]).toMatchObject({
      actor: 'Sistema',
      before: null,
      after: 'Pendiente',
      reason: null,
    });
    expect(events[1]).toMatchObject({
      actor: 'Rita Paz',
      before: 'Pendiente',
      after: 'Aceptado',
      reason: null,
    });
    expect(events[2]).toMatchObject({
      actor: 'Carlos Méndez',
      before: 'Aceptado',
      after: 'Reemplazado',
      reason: 'Reasignación por viaje del revisor',
    });
  });

  it('crea un evento inicial con Sistema si la asignación no trae cambios', () => {
    const assignment: BookletReviewAssignmentDto = {
      id: 405,
      reviewer: { personId: 22, fullName: 'Elena Vargas' },
      status: 'PENDING',
      assignedAt: '2027-03-06T09:00:00Z',
      changes: [],
    };

    const events = reviewAssignmentsToTimelineEvents([assignment]);

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      actor: 'Sistema',
      at: '2027-03-06T09:00:00Z',
      before: null,
      after: 'Pendiente',
      reason: null,
    });
  });

  it('cubre rechazos y combina varias asignaciones en una misma lista', () => {
    const rejected: BookletReviewAssignmentDto = {
      id: 406,
      reviewer: { personId: 30, fullName: 'Marco Díaz' },
      status: 'REJECTED',
      assignedAt: '2027-02-19T12:00:00Z',
      changes: [
        {
          status: 'PENDING',
          changedAt: '2027-02-19T12:00:00Z',
        },
        {
          status: 'REJECTED',
          changedBy: { personId: 30, fullName: 'Marco Díaz' },
          changedAt: '2027-02-19T18:00:00Z',
          reason: '   ',
        },
      ],
    };

    const events = reviewAssignmentsToTimelineEvents([rejected, REPLACED_ASSIGNMENT]);

    expect(events).toHaveLength(5);
    expect(events[1]).toMatchObject({
      actor: 'Marco Díaz',
      before: 'Pendiente',
      after: 'Rechazado',
      reason: null,
    });
  });
});
