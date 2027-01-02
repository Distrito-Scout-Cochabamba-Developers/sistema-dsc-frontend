import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';

import { DEMO_PASSWORD } from './support';

/** Nivel de un dirigente tal como lo devuelve la API. */
export interface GrantedLevel {
  readonly id: number;
  readonly levelCode: string;
  readonly origin: string;
  readonly current: boolean;
  readonly grantedAt: string;
  readonly grantedBy: { readonly fullName: string };
  readonly withdrawal: {
    readonly reason: string;
    readonly withdrawnAt: string;
    readonly withdrawnBy: { readonly fullName: string };
  } | null;
}

/** Cuenta de la demo con sesión propia contra la API real, sin pasar por la interfaz. */
export class ApiUser {
  private constructor(
    private readonly request: APIRequestContext,
    private readonly headers: Record<string, string>,
  ) {}

  /**
   * Inicia sesión con una cuenta de la demo.
   *
   * @param request - Contexto HTTP de la prueba.
   * @param identifier - Usuario.
   * @returns La cuenta lista para llamar a la API.
   */
  static async signIn(request: APIRequestContext, identifier: string): Promise<ApiUser> {
    const response = await request.post('/api/v1/auth/login', {
      data: { identifier, password: DEMO_PASSWORD },
    });
    expect(response.status(), `inicio de sesión de ${identifier}`).toBe(200);
    const { token } = await response.json();
    return new ApiUser(request, { Authorization: `Bearer ${token}` });
  }

  /** Lee un recurso que debe existir. */
  async get<T>(path: string): Promise<T> {
    const response = await this.request.get(`/api/v1/${path}`, { headers: this.headers });
    expect(response.status(), `GET ${path}`).toBe(200);
    return response.json();
  }

  /** Envía la petición y devuelve la respuesta sin exigir éxito. */
  post(path: string, data: unknown = {}): Promise<APIResponse> {
    return this.request.post(`/api/v1/${path}`, { headers: this.headers, data });
  }

  /** Envía la petición y exige el estado indicado. */
  async postOk<T>(path: string, data: unknown = {}, status = 200): Promise<T> {
    const response = await this.post(path, data);
    expect(response.status(), `POST ${path}: ${await response.text()}`).toBe(status);
    return response.json();
  }

  /** Identificador del dirigente con ese Carnet de Identidad. */
  async personIdOf(ci: string): Promise<number> {
    const [leader] = await this.get<{ personId: number }[]>(
      `training-history/leaders?search=${ci}`,
    );
    return leader!.personId;
  }

  /** Niveles vigentes y retirados del dirigente. */
  levelsOf(personId: number): Promise<GrantedLevel[]> {
    return this.get(`leaders/${personId}/training-levels`);
  }

  /** Registra un nivel a mano. */
  grant(personId: number, levelCode: string): Promise<GrantedLevel> {
    return this.postOk(
      `leaders/${personId}/training-levels`,
      { levelCode, grantedOn: '2024-05-10' },
      201,
    );
  }

  /** Retira un nivel por el endpoint de retiro. */
  withdraw(personId: number, levelId: number, reason: string): Promise<GrantedLevel> {
    return this.postOk(`leaders/${personId}/training-levels/${levelId}/withdrawal`, { reason });
  }

  /** Deja al dirigente exactamente con esos niveles vigentes, sin importar las ejecuciones previas. */
  async resetLevels(personId: number, ...levelCodes: string[]): Promise<GrantedLevel[]> {
    for (const level of await this.levelsOf(personId)) {
      if (level.current) {
        await this.withdraw(personId, level.id, 'Preparación de la prueba');
      }
    }
    const granted: GrantedLevel[] = [];
    for (const code of levelCodes) {
      granted.push(await this.grant(personId, code));
    }
    return granted;
  }
}

/** Exige un Problem Details con ese estado y tipo. */
export async function expectProblem(
  response: APIResponse,
  status: number,
  type: string,
): Promise<void> {
  const body = await response.text();
  expect(response.status(), body).toBe(status);
  expect(JSON.parse(body).type).toBe(type);
}
