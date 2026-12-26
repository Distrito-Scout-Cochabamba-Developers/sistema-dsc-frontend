/**
 * Perfil autenticado en la sesión de aplicación.
 * La API no entrega Carnet de Identidad ni teléfono.
 */
export interface AuthUserProfile {
  readonly id: number;
  readonly personId: number;
  readonly username: string;
  readonly email: string;
  readonly roles: readonly string[];
  /** Nombres y apellidos; vacío si la API no los envía. Nunca es el username. */
  readonly displayName: string;
}

/**
 * Adapta el DTO de la API al modelo de sesión del frontend.
 *
 * @param dto - Perfil camelCase de login o `/me`.
 */
export function toAuthUserProfile(dto: {
  readonly id: number;
  readonly personId?: number;
  readonly username: string;
  readonly email: string;
  readonly fullName?: string;
  readonly roles: readonly string[] | null;
}): AuthUserProfile {
  return {
    id: dto.id,
    personId: dto.personId ?? 0,
    username: dto.username?.trim() ?? '',
    email: dto.email,
    roles: dto.roles ?? [],
    displayName: dto.fullName?.trim() ?? '',
  };
}
