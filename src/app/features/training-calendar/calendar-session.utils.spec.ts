import {
  canCancelEnrollment,
  canEnroll,
  mandatoryLevelNames,
  sessionBadge,
  sessionBadgeLabel,
  sessionDays,
  sessionLines,
  sessionSeatsLabel,
  sessionsOnDay,
} from './calendar-session.utils';
import type { CalendarSessionApiDto } from './training-calendar.models';

describe('calendar-session.utils', () => {
  const now = new Date('2026-11-10T12:00:00');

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

  it('marca disponible una sesión abierta o programada con cupos', () => {
    const open = session({});
    expect(sessionBadge(open, now)).toBe('available');
    expect(canEnroll(open, now)).toBe(true);

    const scheduled = session({ status: 'SCHEDULED' });
    expect(sessionBadge(scheduled, now)).toBe('available');
    expect(canEnroll(scheduled, now)).toBe(true);
  });

  it('prioriza inscrito sobre cupos restantes', () => {
    expect(sessionBadge(session({ isEnrolled: true }), now)).toBe('enrolled');
    expect(canEnroll(session({ isEnrolled: true }), now)).toBe(false);
  });

  it('marca cupo lleno y finalizado', () => {
    expect(sessionBadge(session({ status: 'FULL', remainingSeats: 0 }), now)).toBe('full');
    expect(
      sessionBadge(session({ endsAt: '2026-11-01T12:00:00.000Z', status: 'OPEN' }), now),
    ).toBe('finished');
  });

  it('sigue disponible entre sesiones y se cierra al terminar la última', () => {
    const running = session({ startsAt: '2026-11-01T12:00:00.000Z' });
    expect(canEnroll(running, now)).toBe(true);
    expect(sessionBadge(running, new Date(running.endsAt))).toBe('finished');
  });

  it('no ofrece inscripción si el servidor la considera cerrada', () => {
    const closed = session({ isEnrollmentOpen: false });
    expect(sessionBadge(closed, now)).toBe('closed');
    expect(canEnroll(closed, now)).toBe(false);
  });

  it('marca cancelado con etiqueta Cancelado y deshabilita inscripción', () => {
    const cancelled = session({ status: 'CANCELLED', remainingSeats: 5 });
    const badge = sessionBadge(cancelled, now);
    expect(badge).toBe('cancelled');
    expect(sessionBadgeLabel(badge)).toBe('Cancelado');
    expect(canEnroll(cancelled, now)).toBe(false);
  });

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

  it('nombra todos los niveles obligatorios y calla si no conoce ninguno', () => {
    const names = mandatoryLevelNames(
      session({
        mandatoryLevels: [
          { code: 'A', name: 'Nivel A' },
          { code: 'B', name: 'Nivel B' },
        ],
      }),
    );
    expect(names).toContain('Nivel A');
    expect(names).toContain('Nivel B');
    expect(mandatoryLevelNames(session({ mandatoryLevels: [] }))).toBe('');
    expect(mandatoryLevelNames(session({}))).toBe('');
  });

  it('solo permite cancelar a quien está inscrito y tiene el permiso del servidor', () => {
    expect(canCancelEnrollment(session({ isEnrolled: true, canCancelEnrollment: true }))).toBe(true);
    expect(canCancelEnrollment(session({ isEnrolled: true }))).toBe(false);
    expect(canCancelEnrollment(session({ isEnrolled: false, canCancelEnrollment: true }))).toBe(
      false,
    );
  });

  it('entrega todas las líneas en el orden de la API', () => {
    const [ae, gi, pj] = ['AE', 'GI', 'PJ'].map((code) => ({ code, name: `Línea ${code}` }));
    const codes = (partial: Partial<CalendarSessionApiDto>) =>
      sessionLines(session(partial)).map(({ code }) => code);

    expect(codes({ lines: [pj!, gi!] })).toEqual(['PJ', 'GI']);
    expect(codes({ lines: [pj!, ae!, gi!] })).toEqual(['PJ', 'AE', 'GI']);
  });

  it('sin el detalle de líneas usa la única que envía la API, o ninguna', () => {
    const single = { moduleTypeCode: 'GI', moduleTypeName: 'Gestión Institucional' };
    expect(sessionLines(session(single))).toEqual([{ code: 'GI', name: 'Gestión Institucional' }]);
    expect(sessionLines(session({ ...single, lines: [] }))).toHaveLength(1);
    expect(sessionLines(session({ moduleTypeCode: '', moduleTypeName: '' }))).toEqual([]);
  });

  it('describe cupos ilimitados', () => {
    expect(sessionSeatsLabel(session({ capacity: null, remainingSeats: null }))).toBe(
      'Sin cupo límite',
    );
  });
});
