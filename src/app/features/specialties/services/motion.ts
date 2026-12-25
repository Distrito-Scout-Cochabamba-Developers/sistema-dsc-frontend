/** Desaceleración de las insignias al llegar a su sitio. */
export const BADGE_EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';

/** Indica si el navegador puede animar y el visitante no pidió reducir el movimiento. */
export function canAnimate(): boolean {
  return (
    typeof Element.prototype.animate === 'function' &&
    !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}
