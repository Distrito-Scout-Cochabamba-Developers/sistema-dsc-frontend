/**
 * Genera los PNG de las vistas previas que falten y borra los que ya no se usan.
 * Se versionan porque dibujarlos exige el Chromium de Playwright, ausente en Docker y en CI.
 * Ejecutar: pnpm previews
 */
import { existsSync, globSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';

import { chromium } from '@playwright/test';

import { ROOT } from './specialty-catalog.mts';
import { IMAGES_PATH, PREVIEW_IMAGE_SIZE, imageFile, listPages } from './specialty-previews.mts';

const directory = join(ROOT, 'public', IMAGES_PATH);
const images = new Map(listPages().map(({ image }) => [imageFile(image), image]));

const stale = globSync('**/*.png', { cwd: directory })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => !images.has(file));
for (const file of stale) rmSync(join(directory, file));

const missing = [...images].filter(([file]) => !existsSync(join(directory, file)));
if (missing.length > 0) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: PREVIEW_IMAGE_SIZE, height: PREVIEW_IMAGE_SIZE },
    });
    for (const [file, { source, background }] of missing) {
      const type = extname(source) === '.svg' ? 'svg+xml' : 'png';
      const data = readFileSync(join(ROOT, 'public', source), 'base64');
      await page.setContent(
        `<body style="margin:0;background:${background}"><img src="data:image/${type};base64,${data}"
          style="display:block;box-sizing:border-box;width:100vw;height:100vh;padding:6%;object-fit:contain">`,
      );
      await page.locator('img').evaluate((image: HTMLImageElement) => image.decode());
      mkdirSync(dirname(join(directory, file)), { recursive: true });
      await page.screenshot({ path: join(directory, file) });
    }
  } finally {
    await browser.close();
  }
}

console.log(
  `Vistas previas: ${images.size} imágenes, ${missing.length} nuevas, ${stale.length} borradas.`,
);
