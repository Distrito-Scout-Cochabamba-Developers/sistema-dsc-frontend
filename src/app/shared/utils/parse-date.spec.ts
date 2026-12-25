import { parseDate } from './parse-date';

describe('parseDate', () => {
  it.each([
    '25/12/26',
    '25/12/2026',
    '25-12-26',
    '25.12.2026',
    '25 12 26',
    '251226',
    '25122026',
    'vie 25/12/26',
    'Viernes 25/12/26',
    'vie. 25/12/26',
    // El día de la semana no manda: puede quedar el anterior al corregir solo el número.
    'mié 25/12/26',
    '2026-12-25',
    '  25/12/26 ',
  ])('entiende «%s»', (text) => {
    expect(parseDate(text, '2026-01-01')).toBe('2026-12-25');
  });

  it('acepta día y mes de una cifra', () => {
    expect(parseDate('5/1/26', '2026-01-01')).toBe('2026-01-05');
    expect(parseDate('sábado 3/1/26', '2026-01-01')).toBe('2026-01-03');
  });

  it.each(['31/02/26', '29/02/27', '00/01/26', '12/13/26', '25/12', '25/12/026', 'mañana', ''])(
    'rechaza «%s»',
    (text) => {
      expect(parseDate(text, '2026-01-01')).toBeNull();
    },
  );

  it('acepta el 29 de febrero de un año bisiesto', () => {
    expect(parseDate('29/02/28', '2026-01-01')).toBe('2028-02-29');
  });

  it('un año de dos cifras a más de 20 años en el futuro es del siglo pasado', () => {
    expect(parseDate('01/01/46', '2026-01-01')).toBe('2046-01-01');
    expect(parseDate('01/01/47', '2026-01-01')).toBe('1947-01-01');
  });
});
