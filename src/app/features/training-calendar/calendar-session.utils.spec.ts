import {
  canEnroll,
  sessionBadge,
  sessionBadgeLabel,
  sessionSeatsLabel,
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

  it('describe cupos ilimitados', () => {
    expect(sessionSeatsLabel(session({ capacity: null, remainingSeats: null }))).toBe(
      'Sin cupo límite',
    );
  });
});
