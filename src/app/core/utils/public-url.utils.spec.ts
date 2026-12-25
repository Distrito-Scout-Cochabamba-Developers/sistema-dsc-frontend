import { DEFAULT_PUBLIC_ORIGIN, parsePublicOrigin, publicUrl } from './public-url.utils';

describe('origen público', () => {
  it.each([undefined, '', '  '])('usa el valor por defecto si no se configura: %j', (value) => {
    expect(parsePublicOrigin(value)).toBe(DEFAULT_PUBLIC_ORIGIN);
  });

  it.each([
    ['https://dsc.example.org', 'https://dsc.example.org'],
    [' https://dsc.example.org/ ', 'https://dsc.example.org'],
    ['http://localhost:4316', 'http://localhost:4316'],
  ])('acepta %j', (value, origin) => {
    expect(parsePublicOrigin(value)).toBe(origin);
  });

  it.each([
    'dsc.example.org',
    'ftp://dsc.example.org',
    'https://dsc.example.org/app',
    'https://dsc.example.org/?a=1',
    'https://dsc.example.org/#a',
    'https://user:clave@dsc.example.org',
    'https://',
  ])('rechaza %j y nombra la variable', (value) => {
    expect(() => parsePublicOrigin(value)).toThrow(/DSC_PUBLIC_ORIGIN/);
  });

  it('forma direcciones absolutas a partir de una ruta', () => {
    expect(publicUrl('/especialidades/lobatos/fotografo')).toBe(
      `${DEFAULT_PUBLIC_ORIGIN}/especialidades/lobatos/fotografo`,
    );
  });
});
