/**
 * Cuenta módulos distintos: el historial repite un módulo por cada aprobación.
 *
 * @param entries - Entradas del historial.
 * @returns Cantidad de módulos sin repetir.
 */
export function countModules(entries: readonly { readonly moduleId: number }[]): number {
  return new Set(entries.map(({ moduleId }) => moduleId)).size;
}
