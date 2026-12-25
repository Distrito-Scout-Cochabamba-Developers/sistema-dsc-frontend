/**
 * Build de producción: comprueba el catálogo de especialidades, compila la aplicación y escribe un
 * HTML por página de especialidades con sus metadatos de vista previa. Los argumentos adicionales se
 * pasan a `ng build`.
 *
 * Cada página es `<ruta>.html`, no `<ruta>/index.html`: así Cloudflare Pages y nginx la sirven en su
 * dirección sin redirigir a una barra final.
 * Ejecutar: pnpm build:prod
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { parsePublicOrigin, publicUrl } from '../src/app/core/utils/public-url.utils.ts';
import { CATALOG_SUMMARY, ROOT, listCatalogProblems } from './specialty-catalog.mts';
import { IMAGES_PATH, imageFile, listPages, renderPagePreview } from './specialty-previews.mts';

const OUTPUT = join(ROOT, 'dist/sistema-dsc-frontend/browser');

/** Termina el build con un mensaje, sin la traza de Node. */
function fail(message: string): never {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function readOrigin(): string {
  try {
    return parsePublicOrigin(process.env['DSC_PUBLIC_ORIGIN']);
  } catch (error) {
    return fail((error as Error).message);
  }
}

const origin = readOrigin();
const problems = listCatalogProblems();
if (problems.length > 0) {
  fail(`El catálogo de especialidades no se puede publicar:\n  ${problems.join('\n  ')}`);
}
console.log(`Catálogo de especialidades comprobado:\n${CATALOG_SUMMARY}`);

const pages = listPages().map((page) => ({
  page,
  imagePath: `${IMAGES_PATH}/${imageFile(page.image)}`,
}));

const missing = pages.filter(({ imagePath }) => !existsSync(join(ROOT, 'public', imagePath)));
if (missing.length > 0) {
  const paths = missing.map(({ page }) => `  ${page.path}`).join('\n');
  fail(
    `Falta la imagen de vista previa de:\n${paths}\nEjecuta \`pnpm previews\` y versiona el resultado.`,
  );
}

const build = spawnSync(
  process.execPath,
  [
    join(ROOT, 'node_modules/@angular/cli/bin/ng.js'),
    'build',
    '--configuration=production',
    `--define=DSC_PUBLIC_ORIGIN=${JSON.stringify(origin)}`,
    ...process.argv.slice(2),
  ],
  { cwd: ROOT, stdio: 'inherit' },
);
if (build.status !== 0) process.exit(build.status ?? 1);

const indexHtml = readFileSync(join(OUTPUT, 'index.html'), 'utf8');
for (const { page, imagePath } of pages) {
  const file = join(OUTPUT, `${page.path}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    renderPagePreview(indexHtml, page, {
      url: publicUrl(page.canonicalPath, origin),
      imageUrl: publicUrl(imagePath, origin),
    }),
  );
}
console.log(`Vistas previas: ${pages.length} páginas para ${origin}`);
if (!process.env['DSC_PUBLIC_ORIGIN']?.trim()) {
  console.warn(
    `\nAVISO: falta DSC_PUBLIC_ORIGIN. Las direcciones impresas, los enlaces compartidos y las vistas previas\n` +
      `llevarán a ${origin}. Si publicas en otra dirección, define la variable y repite el build.\n`,
  );
}
