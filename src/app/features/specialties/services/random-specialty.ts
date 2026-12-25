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

/**
 * Fila del sorteo: candidatas en desorden con la elegida en `stop` y una vecina a cada extremo.
 *
 * @param items - Al menos dos candidatas; si son pocas, se repiten.
 */
export function drawStrip<T>(
  items: readonly T[],
  chosen: T,
  length: number,
  random: () => number,
): { readonly strip: readonly T[]; readonly stop: number } {
  const others = items
    .filter((item) => item !== chosen)
    .map((item) => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
  const stop = length;
  const strip = Array.from({ length: length + 2 }, (_, index) =>
    index === stop ? chosen : others[index % others.length]!,
  );
  return { strip, stop };
}
