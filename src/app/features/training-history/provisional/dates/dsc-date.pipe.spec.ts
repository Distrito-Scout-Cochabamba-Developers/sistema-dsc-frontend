import { DscDatePipe } from './dsc-date.pipe';

describe('DscDatePipe (provisional #190)', () => {
  const pipe = new DscDatePipe();

  it('formatea una fecha yyyy-MM-dd como dd/MM/yyyy sin desplazarla por zona horaria', () => {
    expect(pipe.transform('2025-01-01')).toBe('01/01/2025');
  });

  it('formatea un instante ISO en hora de Bolivia', () => {
    expect(pipe.transform('2026-12-05T02:30:00Z')).toBe('04/12/2026');
  });

  it('devuelve cadena vacía sin fecha', () => {
    expect(pipe.transform(null)).toBe('');
  });
});
