import { clearStoredAuth, readStoredAuth, writeStoredAuth } from './auth-token.storage';

describe('auth-token.storage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('si el navegador bloquea el almacenamiento, se comporta como una visita sin sesión', () => {
    for (const store of ['localStorage', 'sessionStorage'] as const) {
      vi.spyOn(globalThis, store, 'get').mockImplementation(() => {
        throw new DOMException('Access is denied', 'SecurityError');
      });
    }
    expect(readStoredAuth()).toBeNull();
    expect(() =>
      writeStoredAuth({ token: 't', expiresAt: '2999-01-01T00:00:00Z', persist: true }),
    ).not.toThrow();
    expect(() => clearStoredAuth()).not.toThrow();
  });
});
