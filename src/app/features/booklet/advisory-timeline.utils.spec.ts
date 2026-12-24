import {
  ACCEPTED_ADVISORY,
  CANCELLED_ADVISORY,
  REJECTED_ADVISORY,
  REQUESTED_ADVISORY,
  TERMINATED_ADVISORY,
} from './booklet.fixtures';
import { advisoriesToTimelineEvents } from './advisory-timeline.utils';

describe('advisoriesToTimelineEvents', () => {
  it('convierte todos los cambios de varios vínculos de un cuadernillo con actor, fechas, estados y motivo', () => {
    const secondAdvisory = {
      ...ACCEPTED_ADVISORY,
      id: 95,
      advisor: { personId: 11, fullName: 'Rita Paz' },
      requestedAt: '2026-12-23T10:00:00Z',
      changes: [
        {
          status: 'REQUESTED' as const,
          changedBy: TERMINATED_ADVISORY.leader,
          changedAt: '2026-12-23T10:00:00Z',
        },
        {
          status: 'ACCEPTED' as const,
          changedBy: { personId: 11, fullName: 'Rita Paz' },
          changedAt: '2026-12-23T12:00:00Z',
        },
      ],
    };

    const events = advisoriesToTimelineEvents([TERMINATED_ADVISORY, secondAdvisory]);

    expect(events).toHaveLength(5);

    const terminated = events.find((e) => e.at === '2026-12-22T15:00:00Z')!;
    expect(terminated.actor).toBe('Ana Rojas');
    expect(terminated.action).toContain('Luis Paz');
    expect(terminated.before).toBe('Aceptado');
    expect(terminated.after).toBe('Terminado');
    expect(terminated.reason).toBe('Cambio de disponibilidad');

    const acceptedSecond = events.find((e) => e.at === '2026-12-23T12:00:00Z')!;
    expect(acceptedSecond.actor).toBe('Rita Paz');
    expect(acceptedSecond.before).toBe('Solicitado');
    expect(acceptedSecond.after).toBe('Aceptado');
    expect(acceptedSecond.reason).toBeNull();
  });

  it('sintetiza la solicitud inicial cuando un vínculo llega sin historial de cambios', () => {
    const withoutChanges = { ...REQUESTED_ADVISORY, changes: [] };

    const events = advisoriesToTimelineEvents([withoutChanges]);

    expect(events).toHaveLength(1);
    expect(events[0]!.actor).toBe('Ana Rojas');
    expect(events[0]!.at).toBe(REQUESTED_ADVISORY.requestedAt);
    expect(events[0]!.before).toBeNull();
    expect(events[0]!.after).toBe('Solicitado');
  });

  it('distingue una solicitud cancelada de una rechazada y conserva el motivo', () => {
    const [, cancelled] = advisoriesToTimelineEvents([CANCELLED_ADVISORY]);
    const [, rejected] = advisoriesToTimelineEvents([REJECTED_ADVISORY]);

    expect(cancelled!.reason).toBe('Ya no tenía los niveles requeridos');
    expect(cancelled!.after).not.toBe(rejected!.after);
    expect(cancelled!.action).not.toBe(rejected!.action);
  });

  it('conserva la transición a rechazado', () => {
    const events = advisoriesToTimelineEvents([REJECTED_ADVISORY]);

    expect(events).toHaveLength(2);
    expect(events[1]!.before).toBe('Solicitado');
    expect(events[1]!.after).toBe('Rechazado');
    expect(events[1]!.actor).toBe('Luis Paz');
  });
});
