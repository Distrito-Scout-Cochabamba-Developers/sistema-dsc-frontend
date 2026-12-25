/**
 * Páginas con vista previa e imágenes PNG que les corresponden, para `build-prod.mts` y
 * `preview-images.mts`.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { basename, dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type {
  PagePreview,
  PreviewImage,
} from '../src/app/features/specialties/specialty-previews.ts';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Carpeta pública de las imágenes generadas. */
export const IMAGES_PATH = '/assets/vistas-previas';

// Los imports de la app no llevan extensión y Node la exige.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const fromApp = context.parentURL?.includes('/src/app/') && specifier.startsWith('.');
    return nextResolve(fromApp ? `${specifier}.ts` : specifier, context);
  },
});

const previews = await import('../src/app/features/specialties/specialty-previews.ts');
const { CUBS_CATALOG } = await import('../src/app/features/specialties/data/cubs/cubs.catalog.ts');
const { SCOUTS_CATALOG } =
  await import('../src/app/features/specialties/data/scouts/scouts.catalog.ts');

export const { PREVIEW_IMAGE_SIZE, renderPagePreview } = previews;

export const PAGES: readonly PagePreview[] = previews.listPagePreviews([
  CUBS_CATALOG,
  SCOUTS_CATALOG,
]);

/**
 * Archivo PNG de una imagen, relativo a `IMAGES_PATH`.
 *
 * El nombre lleva la huella del original: si cambia, el PNG anterior deja de valer y los receptores
 * no reutilizan el que tenían guardado.
 */
export function imageFile({ source, background }: PreviewImage): string {
  const name = basename(source, extname(source));
  // En latin1 no se pierde ningún byte; se ignora el fin de línea que ponga Git en los SVG.
  const original = readFileSync(join(ROOT, 'public', source), 'latin1').replaceAll('\r\n', '\n');
  const hash = createHash('sha256')
    .update(original, 'latin1')
    .update(`${background} ${PREVIEW_IMAGE_SIZE}`)
    .digest('hex')
    .slice(0, 8);
  return `${basename(dirname(source))}/${name}-${hash}.png`;
}
