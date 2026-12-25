/** Origen que `build:prod` sustituye al compilar; ausente en desarrollo y pruebas. */
declare const DSC_PUBLIC_ORIGIN: string | undefined;

/** Origen público cuando el build no define `DSC_PUBLIC_ORIGIN`. */
export const DEFAULT_PUBLIC_ORIGIN = 'https://sistema-dsc-pruebas.pages.dev';

/**
 * Valida el origen público configurado para el build.
 *
 * @param value - Contenido de `DSC_PUBLIC_ORIGIN`; vacío equivale a no configurarlo.
 * @returns El origen sin barra final.
 * @throws {Error} Si no es solo un origen `http(s)`.
 */
export function parsePublicOrigin(value: string | undefined): string {
  const text = value?.trim();
  if (!text) return DEFAULT_PUBLIC_ORIGIN;
  const url = URL.canParse(text) ? new URL(text) : undefined;
  if (!url || !/^https?:$/.test(url.protocol) || url.href !== `${url.origin}/`) {
    throw new Error(
      `DSC_PUBLIC_ORIGIN no es válido: «${text}». Usa solo el origen, por ejemplo ${DEFAULT_PUBLIC_ORIGIN}`,
    );
  }
  return url.origin;
}

/**
 * Dirección pública canónica de una ruta de la aplicación, para compartirla fuera de ella.
 *
 * @param path - Ruta que comienza con `/`, sin datos personales ni filtros.
 * @param origin - Solo lo indican las herramientas de build; la app usa el origen compilado.
 */
export function publicUrl(path: string, origin = compiledOrigin()): string {
  return new URL(path, origin).href;
}

function compiledOrigin(): string {
  return typeof DSC_PUBLIC_ORIGIN === 'undefined' ? DEFAULT_PUBLIC_ORIGIN : DSC_PUBLIC_ORIGIN;
}
