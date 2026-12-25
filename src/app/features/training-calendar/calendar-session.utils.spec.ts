import { sessionDays, sessionsOnDay } from './calendar-session.utils';
import type { CalendarSessionApiDto } from './training-calendar.models';

describe('calendar-session.utils', () => {
  function session(partial: Partial<CalendarSessionApiDto>): CalendarSessionApiDto {
    return {
      id: 1,
      moduleCode: 'M1',
      moduleName: 'Módulo',
      moduleTypeCode: 'AE',
      moduleTypeName: 'Adultos en el Escultismo',
      startsAt: '2026-11-12T12:00:00.000Z',
      endsAt: '2026-11-12T16:00:00.000Z',
      location: null,
      status: 'OPEN',
      capacity: 10,
      enrolledCount: 3,
      remainingSeats: 7,
      isEnrolled: false,
      isEnrollmentOpen: true,
      ...partial,
    };
  }

  it('reúne los días de Bolivia con sesión, sin repetir y entre meses', () => {
    const several = session({
      schedules: [
        // 31/01 a las 21:00 en Bolivia; en UTC ya es febrero.
        { startsAt: '2027-02-01T01:00:00Z', endsAt: '2027-02-01T02:00:00Z' },
        { startsAt: '2027-02-02T13:00:00Z', endsAt: '2027-02-02T15:00:00Z' },
        { startsAt: '2027-02-02T19:00:00Z', endsAt: '2027-02-02T21:00:00Z' },
      ],
    });
    expect(sessionDays(several)).toEqual(['2027-01-31', '2027-02-02']);
  });

  it('sin el detalle de sesiones solo conoce el día de inicio', () => {
    const range = { startsAt: '2026-11-12T12:00:00Z', endsAt: '2026-11-15T16:00:00Z' };
    expect(sessionDays(session(range))).toEqual(['2026-11-12']);
    expect(sessionDays(session({ ...range, schedules: [] }))).toEqual(['2026-11-12']);
  });

  it('ordena las programaciones de un día por la hora de su sesión de ese día', () => {
    const evening = session({
      id: 1,
      startsAt: '2027-01-01T12:00:00Z',
      schedules: [
        { startsAt: '2027-01-01T12:00:00Z', endsAt: '2027-01-01T13:00:00Z' },
        { startsAt: '2027-01-03T23:00:00Z', endsAt: '2027-01-04T00:00:00Z' },
      ],
    });
    const morning = session({ id: 2, startsAt: '2027-01-03T12:00:00Z' });

    expect(sessionsOnDay([evening, morning], '2027-01-03').map(({ id }) => id)).toEqual([2, 1]);
    expect(sessionsOnDay([evening, morning], '2027-01-01').map(({ id }) => id)).toEqual([1]);
    expect(sessionsOnDay([evening, morning], '2027-01-02')).toEqual([]);
  });
});
