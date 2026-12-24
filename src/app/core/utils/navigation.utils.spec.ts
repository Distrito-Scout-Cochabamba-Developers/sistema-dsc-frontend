import { safeInternalUrl } from './navigation.utils';

describe('safeInternalUrl', () => {
  it('acepta rutas relativas de la app', () => {
    expect(safeInternalUrl('/formacion/asistencia/1')).toBe('/formacion/asistencia/1');
  });

  it('rechaza open-redirects', () => {
    expect(safeInternalUrl('https://evil.example')).toBe('/');
    expect(safeInternalUrl('//evil.example')).toBe('/');
    expect(safeInternalUrl(null)).toBe('/');
  });

  it('rechaza tabuladores y saltos de línea, que el navegador elimina y forman `//host`', () => {
    expect(safeInternalUrl('/\t/evil.example')).toBe('/');
    expect(safeInternalUrl('/\n/evil.example')).toBe('/');
  });
});
