import { formatDate, formatDateTime, formatDateTimeRange } from './format-date';

describe('formatDate', () => {
  it('acompaña la fecha con su día de la semana sin desplazarla', () => {
    expect(formatDate('2026-12-25')).toBe('vie 25/12/26');
    expect(formatDate('2026-12-25', 'long')).toBe('Viernes 25/12/26');
  });

  it('usa el día de Bolivia para un instante', () => {
    expect(formatDate('2026-12-05T02:30:00Z')).toBe('vie 04/12/26');
    expect(formatDateTime('2026-12-05T02:30:00Z')).toBe('vie 04/12/26, 22:30');
  });

  it('devuelve sin cambios lo que no es una fecha', () => {
    expect(formatDate('sin fecha')).toBe('sin fecha');
  });
});

describe('formatDateTimeRange', () => {
  it('no repite la fecha si termina el mismo día de Bolivia', () => {
    expect(formatDateTimeRange('2026-12-26T21:00:00-04:00', '2026-12-26T22:30:00-04:00')).toBe(
      'sáb 26/12/26, 21:00 a 22:30',
    );
  });

  it('incluye la fecha final si termina otro día', () => {
    expect(formatDateTimeRange('2026-12-26T22:00:00-04:00', '2026-12-27T01:00:00-04:00')).toBe(
      'sáb 26/12/26, 22:00 a dom 27/12/26, 01:00',
    );
  });
});
