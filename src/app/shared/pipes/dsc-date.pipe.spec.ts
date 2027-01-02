import { DscDatePipe, DscDateTimePipe } from './dsc-date.pipe';

describe('DscDatePipe', () => {
  const pipe = new DscDatePipe();

  it('formatea una fecha yyyy-MM-dd sin desplazarla por zona horaria', () => {
    expect(pipe.transform('2025-01-01')).toBe('mié 01/01/25');
  });

  it('formatea un instante ISO en hora de Bolivia', () => {
    expect(pipe.transform('2026-12-05T02:30:00Z')).toBe('vie 04/12/26');
  });

  it('a las 02:00 UTC muestra todavía el día anterior de Bolivia', () => {
    expect(pipe.transform('2026-12-06T02:00:00Z')).toBe('sáb 05/12/26');
  });

  it('admite el día completo', () => {
    expect(pipe.transform('2025-01-01', 'long')).toBe('Miércoles 01/01/25');
  });

  it('devuelve cadena vacía sin fecha', () => {
    expect(pipe.transform(null)).toBe('');
  });
});

describe('DscDateTimePipe', () => {
  const pipe = new DscDateTimePipe();

  it('formatea fecha y hora de Bolivia', () => {
    expect(pipe.transform('2026-12-05T02:30:00Z')).toBe('vie 04/12/26, 22:30');
  });

  it('devuelve cadena vacía sin valor', () => {
    expect(pipe.transform(undefined)).toBe('');
  });
});
