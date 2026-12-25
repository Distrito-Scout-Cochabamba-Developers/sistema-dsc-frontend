import { InjectionToken } from '@angular/core';

/** Fuente de azar del catálogo: número en [0, 1), como `Math.random`. */
export const RANDOM_SOURCE = new InjectionToken<() => number>('RANDOM_SOURCE', {
  providedIn: 'root',
  factory: () => Math.random,
});

/**
 * Elemento al azar, todos con la misma probabilidad.
 *
 * @returns `undefined` si no hay candidatos.
 */
export function pickRandom<T>(items: readonly T[], random: () => number): T | undefined {
  return items[Math.floor(random() * items.length)];
}
