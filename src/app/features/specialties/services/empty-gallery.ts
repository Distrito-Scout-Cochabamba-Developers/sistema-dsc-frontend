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
 * Explica por qué la galería quedó vacía y qué hacer.
 *
 * @param context.hiddenByProgress - Sin el filtro de progreso habría resultados.
 * @param context.anyStarted - Alguna ficha de la rama tiene marcas.
 */
export function describeEmptyGallery({
  branchName,
  gallery: { categories, category, search, progress },
  hiddenByProgress,
  anyStarted,
}: {
  readonly branchName: string;
  readonly gallery: Gallery;
  readonly hiddenByProgress: boolean;
  readonly anyStarted: boolean;
}): EmptyGalleryMessage {
  const categoryName = categories.find(({ id }) => id === category)?.name;
  const place = [branchName, categoryName].filter(Boolean).join(' · ');
  const label = progress && PROGRESS_LABELS[progress];

  if (!hiddenByProgress) {
    return {
      cause: 'search',
      title: `No encontramos «${search}»`,
      hint: `Buscaste en ${[place, label].filter(Boolean).join(' · ')}. Prueba con otra palabra.`,
    };
  }
  if (!anyStarted) {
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
