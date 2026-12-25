import { CUBS_CATALOG } from './data/cubs/cubs.catalog';
import { SCOUTS_CATALOG } from './data/scouts/scouts.catalog';
import { listSpecialties } from './services/branch-specialties';
import { listPagePreviews, renderPagePreview, specialtyTitle } from './specialty-previews';
import type { BranchCatalog, Specialty } from './specialty.models';

const INDEX = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>Sistema DSC</title><base href="/"></head><body><app-root></app-root>
<script src="main-ABC.js" type="module"></script></body></html>`;

const specialty = (over: Partial<Specialty> = {}): Specialty => ({
  id: 'cubs-nueva',
  slug: 'nueva',
  name: 'Nueva',
  branch: 'CUBS',
  category: 'nature',
  badge: 'nueva.svg',
  description: 'Descripción de la ficha nueva.',
  keywords: ['nueva'],
  requirements: [{ id: 'explorar', text: 'Exploro.' }],
  ...over,
});

const catalog = (...specialties: Specialty[]): BranchCatalog => ({
  branch: 'CUBS',
  categories: [{ id: 'nature', name: 'Vida en Naturaleza', specialties }],
});

const pageOf = (catalogs: readonly BranchCatalog[], path: string) =>
  listPagePreviews(catalogs).find((page) => page.path === path)!;

/** Lee el HTML como un receptor que no ejecuta scripts. */
function read(catalogs: readonly BranchCatalog[], path: string) {
  const html = renderPagePreview(INDEX, pageOf(catalogs, path), {
    url: `https://dsc.example.org${pageOf(catalogs, path).canonicalPath}`,
    imageUrl: 'https://dsc.example.org/insignia.png',
  });
  const page = new DOMParser().parseFromString(html, 'text/html');
  const meta = (key: string) =>
    page.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.getAttribute('content');
  return { html, page, meta };
}

describe('vistas previas de especialidades', () => {
  it('cubre /especialidades, cada rama y cada ficha publicada, sin repetir rutas', () => {
    const catalogs = [CUBS_CATALOG, SCOUTS_CATALOG];
    const paths = listPagePreviews(catalogs).map((page) => page.path);
    const count = catalogs.flatMap(listSpecialties).length;
    expect(paths).toHaveLength(count + 3);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toEqual(
      expect.arrayContaining([
        '/especialidades',
        '/especialidades/lobatos',
        '/especialidades/exploradores/fotografo',
      ]),
    );
  });

  it('distingue las dos fichas de Fotógrafo por rama, insignia y descripción', () => {
    const catalogs = [CUBS_CATALOG, SCOUTS_CATALOG];
    const cubs = pageOf(catalogs, '/especialidades/lobatos/fotografo');
    const scouts = pageOf(catalogs, '/especialidades/exploradores/fotografo');
    expect(cubs.title).toMatch(/Fotógrafo.*Lobatos/);
    expect(scouts.title).toMatch(/Fotógrafo.*Exploradores/);
    expect(cubs.image.source).toBe('/assets/especialidades/lobatos/fotografo.svg');
    expect(scouts.image.source).toBe('/assets/especialidades/exploradores/fotografo.svg');
    expect(cubs.description).not.toBe(scouts.description);
  });

  it('una ficha nueva obtiene sus metadatos del contenido', () => {
    const { page, meta } = read([catalog(specialty())], '/especialidades/lobatos/nueva');
    expect(page.title).toContain('Nueva');
    expect(meta('og:title')).toContain('Nueva');
    expect(meta('og:title')).toContain('Lobatos');
    expect(meta('og:description')).toBe('Descripción de la ficha nueva.');
    expect(meta('description')).toBe('Descripción de la ficha nueva.');
    expect(meta('og:url')).toBe('https://dsc.example.org/especialidades/lobatos/nueva');
    expect(meta('og:image')).toBe('https://dsc.example.org/insignia.png');
    expect(meta('og:image:alt')).toContain('Nueva');
  });

  it('no publica páginas de una rama sin fichas', () => {
    const paths = listPagePreviews([catalog(specialty()), { branch: 'SCOUTS', categories: [] }]);
    expect(paths.map((page) => page.path)).toEqual([
      '/especialidades',
      '/especialidades/lobatos',
      '/especialidades/lobatos/nueva',
    ]);
  });

  it('una dirección anterior se presenta como la ficha vigente', () => {
    const catalogs = [
      { ...catalog(specialty()), aliases: [{ slug: 'antigua', targetSlug: 'nueva' }] },
    ];
    const old = read(catalogs, '/especialidades/lobatos/antigua');
    const current = read(catalogs, '/especialidades/lobatos/nueva');
    expect(old.html).toBe(current.html);
    expect(old.meta('og:url')).toBe('https://dsc.example.org/especialidades/lobatos/nueva');
  });

  it('una ficha retirada y su dirección anterior se presentan como retiro, con el emblema', () => {
    const catalogs = [
      {
        ...catalog(specialty()),
        aliases: [{ slug: 'radio', targetSlug: 'radioescucha' }],
        retired: [{ id: 'cubs-radioescucha', slug: 'radioescucha', name: 'Radioescucha' }],
      },
    ];
    const page = pageOf(catalogs, '/especialidades/lobatos/radioescucha');
    expect(page.title).toMatch(/Radioescucha.*Lobatos/);
    expect(page.title).not.toBe(specialtyTitle({ name: 'Radioescucha' }, { name: 'Lobatos' }));
    expect(page.image.source).toBe('/assets/ramas/lobatos.svg');
    expect(read(catalogs, '/especialidades/lobatos/radio').html).toBe(
      read(catalogs, '/especialidades/lobatos/radioescucha').html,
    );
  });

  it('falla si una dirección anterior no lleva a ninguna ficha de su rama', () => {
    const broken = {
      ...catalog(specialty()),
      aliases: [{ slug: 'antigua', targetSlug: 'no-existe' }],
    };
    expect(() => listPagePreviews([broken])).toThrow(/antigua/);
  });

  it('escapa el contenido y conserva el resto de la aplicación', () => {
    const name = `Niños & "Rol" <script>alert('1')</script> $& $1`;
    const { html, page, meta } = read(
      [catalog(specialty({ name, description: name }))],
      '/especialidades/lobatos/nueva',
    );
    expect(meta('og:title')).toContain(name);
    expect(meta('og:description')).toBe(name);
    expect(page.title).toContain(name);
    expect(page.querySelectorAll('title')).toHaveLength(1);
    expect(page.querySelectorAll('script')).toHaveLength(1);
    expect(page.querySelector('app-root')).not.toBeNull();
    expect(html).not.toContain('<script>');
  });

  it('falla si el HTML de la aplicación no tiene título que reemplazar', () => {
    const page = pageOf([catalog(specialty())], '/especialidades');
    expect(() => renderPagePreview('<html></html>', page, { url: '', imageUrl: '' })).toThrow();
  });
});
