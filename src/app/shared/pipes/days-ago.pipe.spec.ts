import { DaysAgoPipe } from './days-ago.pipe';

describe('DaysAgoPipe', () => {
  const pipe = new DaysAgoPipe();

  beforeEach(() => {
    vi.useFakeTimers();
    // 2026-12-06 02:00 UTC = 2026-12-05 22:00 en Bolivia (UTC-4).
    vi.setSystemTime(new Date('2026-12-06T02:00:00Z'));
  });

  afterEach(() => vi.useRealTimers());

  it.each([
    ['2026-12-05', 'Hoy'],
    ['2026-12-04', 'Ayer'],
    ['2026-12-03', 'Hace 2 días'],
    ['2026-11-20', 'Hace 15 días'],
    ['2025-12-05', 'Hace 365 días'],
  ])('cuenta días de calendario de Bolivia desde %s', (date, expected) => {
    expect(pipe.transform(date)).toBe(expected);
  });

  it.each([
    ['2026-12-06T01:59:00Z', 'Hoy'],
    ['2026-12-05T04:00:00Z', 'Hoy'],
    ['2026-12-05T03:59:00Z', 'Ayer'],
  ])('ubica el instante %s en su día de Bolivia, sin contar horas', (instant, expected) => {
    expect(pipe.transform(instant)).toBe(expected);
  });

  it.each([
    ['2026-12-06', 'Mañana'],
    ['2026-12-20', 'En 15 días'],
  ])('indica cuánto falta para la fecha futura %s', (date, expected) => {
    expect(pipe.transform(date)).toBe(expected);
  });

  it.each([null, undefined, ''])('devuelve cadena vacía sin fecha (%s)', (value) => {
    expect(pipe.transform(value)).toBe('');
  });

  it('devuelve el mismo valor si no es una fecha', () => {
    expect(pipe.transform('sin dato')).toBe('sin dato');
  });
});
