import {
  type ModuleProgramming,
  type ProgrammingState,
  canCancelEnrollment,
  enrollmentRefusal,
  joinNames,
  occupancyLabel,
  programmingLines,
  programmingState,
} from './module-programming';

describe('module-programming', () => {
  const now = new Date('2026-11-10T12:00:00');

  function session(partial: Partial<ModuleProgramming>): ModuleProgramming {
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
      enrolledCount: 3,
      remainingSeats: 7,
      isEnrolled: false,
      isEnrollmentOpen: true,
      ...partial,
    };
  }

  it('marca disponible una sesión abierta o programada con cupos', () => {
    const open = session({});
    expect(programmingState(open, now)).toBe('open');
    expect(programmingState(open, now)).toBe('open');

    const scheduled = session({ status: 'SCHEDULED' });
    expect(programmingState(scheduled, now)).toBe('open');
    expect(programmingState(scheduled, now)).toBe('open');
  });

  it('prioriza inscrito sobre cupos restantes', () => {
    expect(programmingState(session({ isEnrolled: true }), now)).toBe('enrolled');
  });

  it('quien dicta el módulo no puede inscribirse, haya cupo o no', () => {
    expect(programmingState(session({ isInstructor: true }), now)).toBe('instructor');
    expect(programmingState(session({ isInstructor: true, remainingSeats: 0 }), now)).toBe(
      'instructor',
    );
    expect(programmingState(session({ isInstructor: true, status: 'CANCELLED' }), now)).toBe(
      'cancelled',
    );
  });

  it('marca cupo lleno y finalizado', () => {
    expect(programmingState(session({ status: 'FULL', remainingSeats: 0 }), now)).toBe('full');
    expect(
      programmingState(session({ endsAt: '2026-11-01T12:00:00.000Z', status: 'OPEN' }), now),
    ).toBe('finished');
  });

  it('sigue disponible entre sesiones y se cierra al terminar la última', () => {
    const running = session({ startsAt: '2026-11-01T12:00:00.000Z' });
    expect(programmingState(running, now)).toBe('open');
    expect(programmingState(running, new Date(running.endsAt))).toBe('finished');
  });

  it('no ofrece inscripción si el servidor la considera cerrada', () => {
    const closed = session({ isEnrollmentOpen: false });
    expect(programmingState(closed, now)).toBe('closed');
  });

  it('una cancelada no admite inscripción aunque queden cupos', () => {
    const cancelled = session({ status: 'CANCELLED', remainingSeats: 5 });
    expect(programmingState(cancelled, now)).toBe('cancelled');
  });

  it('une todos los nombres, o nada', () => {
    const names = joinNames([
          { code: 'A', name: 'Nivel A' },
          { code: 'B', name: 'Nivel B' },
        ]);
    expect(names).toContain('Nivel A');
    expect(names).toContain('Nivel B');
    expect(joinNames([])).toBe('');
  });

  it('solo permite cancelar a quien está inscrito y tiene el permiso del servidor', () => {
    expect(canCancelEnrollment(session({ isEnrolled: true, canCancelEnrollment: true }))).toBe(true);
    expect(canCancelEnrollment(session({ isEnrolled: true }))).toBe(false);
    expect(canCancelEnrollment(session({ isEnrolled: false, canCancelEnrollment: true }))).toBe(
      false,
    );
  });

  it('da un motivo solo cuando la acción ya no está disponible', () => {
    const future = { startsAt: '2099-11-12T12:00:00Z', endsAt: '2099-11-12T16:00:00Z' };
    const open = session(future);
    const enrolled = session({ ...future, isEnrolled: true, canCancelEnrollment: true });

    expect(enrollmentRefusal('enroll', open)).toBeNull();
    expect(enrollmentRefusal('cancel', enrolled)).toBeNull();
    expect(enrollmentRefusal('enroll', enrolled)).toBeTruthy();
    expect(enrollmentRefusal('cancel', open)).toBeTruthy();
    expect(enrollmentRefusal('enroll', undefined)).toBeTruthy();
  });

  it('entrega todas las líneas en el orden de la API', () => {
    const [ae, gi, pj] = ['AE', 'GI', 'PJ'].map((code) => ({ code, name: `Línea ${code}` }));
    const codes = (partial: Partial<ModuleProgramming>) =>
      programmingLines(session(partial)).map(({ code }) => code);

    expect(codes({ lines: [pj!, gi!] })).toEqual(['PJ', 'GI']);
    expect(codes({ lines: [pj!, ae!, gi!] })).toEqual(['PJ', 'AE', 'GI']);
  });

  it('sin el detalle de líneas usa la única que envía la API, o ninguna', () => {
    const single = { moduleTypeCode: 'GI', moduleTypeName: 'Gestión Institucional' };
    expect(programmingLines(session(single))).toEqual([{ code: 'GI', name: 'Gestión Institucional' }]);
    expect(programmingLines(session({ ...single, lines: [] }))).toHaveLength(1);
    expect(programmingLines(session({ moduleTypeCode: '', moduleTypeName: '' }))).toEqual([]);
  });

  describe('occupancyLabel', () => {
    const label = (partial: Partial<ModuleProgramming>, state: ProgrammingState = 'open') =>
      occupancyLabel(session(partial), state);

    it('informa cuántos cupos quedan y cuántas personas hay inscritas', () => {
      expect(label({ remainingSeats: 7, enrolledCount: 3 })).toBe(
        'Quedan 7 cupos · 3 personas inscritas',
      );
      expect(label({ remainingSeats: 1, enrolledCount: 1 })).toBe('Queda 1 cupo · 1 persona inscrita');
      expect(label({ remainingSeats: 0, enrolledCount: 10 }, 'full')).toBe(
        'No quedan cupos · 10 personas inscritas',
      );
    });

    it('sin límite de cupos no lo anuncia, solo cuenta a las personas', () => {
      expect(label({ remainingSeats: null, enrolledCount: 4 })).toBe('4 personas inscritas');
      expect(label({ remainingSeats: null, enrolledCount: 0 })).not.toMatch(/cupo|límite|\d/i);
    });

    it.each<ProgrammingState>(['closed', 'finished', 'cancelled'])(
      'omite los cupos si ya nadie puede inscribirse (%s)',
      (state) => {
        expect(label({ remainingSeats: 7, enrolledCount: 3 }, state)).toBe('3 personas inscritas');
      },
    );
  });
});
