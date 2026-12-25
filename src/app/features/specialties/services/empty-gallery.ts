import type { Gallery } from './gallery-filters';
import { PROGRESS_LABELS } from './specialty-progress.service';

/** Mensaje de una galería sin resultados. */
export interface EmptyGalleryMessage {
  /** Filtro que conviene quitar. */
  readonly cause: 'progress' | 'search';
  readonly title: string;
  readonly hint: string;
}

/**
 * Traduce el motivo de vacío decidido en el filtrado al mensaje y sugerencia de la página.
 *
 * @param branchName - Nombre visible de la rama.
 * @param gallery - Resultado del filtrado con su `emptyReason`.
 * @returns Mensaje para el estado vacío, o `null` si la galería tiene resultados.
 */
export function describeEmptyGallery(
  branchName: string,
  { categories, category, search, progress, emptyReason }: Gallery,
): EmptyGalleryMessage | null {
  if (!emptyReason) return null;

  const categoryName = categories.find(({ id }) => id === category)?.name;
  const place = [branchName, categoryName].filter(Boolean).join(' · ');
  const label = progress && PROGRESS_LABELS[progress];

  if (emptyReason === 'search') {
    return {
      cause: 'search',
      title: `No encontramos «${search}»`,
      hint: `Buscaste en ${[place, label].filter(Boolean).join(' · ')}. Prueba con otra palabra.`,
    };
  }
  if (emptyReason === 'no-started') {
    return {
      cause: 'progress',
      title: 'Aún no empezaste ninguna especialidad',
      hint: `Abre una ficha de ${branchName} y marca los requisitos que ya cumpliste.`,
    };
  }
  return {
    cause: 'progress',
    title: `Ninguna especialidad en «${label}»`,
    hint: `Buscamos en ${place}${search ? ` con el texto «${search}»` : ''}.`,
  };
}
