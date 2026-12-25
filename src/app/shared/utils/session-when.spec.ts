import { sessionWhen } from './session-when';

const FRIDAY = { startsAt: '2026-12-25T08:00:00-04:00', endsAt: '2026-12-25T12:30:00-04:00' };
const SATURDAY = { startsAt: '2026-12-26T08:00:00-04:00', endsAt: '2026-12-26T12:30:00-04:00' };
const BOTH_DAYS = { startsAt: FRIDAY.startsAt, endsAt: SATURDAY.endsAt };

describe('sessionWhen', () => {
  it('muestra el horario de una programación de un solo día', () => {
    expect(sessionWhen(FRIDAY)).toEqual(['Viernes 25/12/26, 08:00 a 12:30']);
  });

  it('enumera cada sesión cuando la API las envía', () => {
    expect(sessionWhen({ ...BOTH_DAYS, schedules: [FRIDAY, SATURDAY] }, 'short')).toEqual([
      'vie 25/12/26, 08:00 a 12:30',
      'sáb 26/12/26, 08:00 a 12:30',
    ]);
  });

  it('sin el detalle, separa inicio y fin si termina otro día', () => {
    const lines = sessionWhen({ ...BOTH_DAYS, schedules: [] });

    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('Viernes 25/12/26, 08:00');
    expect(lines[1]).toContain('Sábado 26/12/26, 12:30');
  });
});
