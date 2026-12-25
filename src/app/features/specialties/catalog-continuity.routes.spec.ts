import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from '../../app.routes';
import { CUBS_CATALOG } from './data/cubs/cubs.catalog';
import { buildGallery } from './services/gallery-filters';
import { SpecialtyCatalogService, findSpecialty } from './services/specialty-catalog.service';
import { preloadSpecialtyRoutes } from './specialties-routes.testing';
import { retiredTitle } from './specialty-previews';
import type { BranchCatalog, Specialty } from './specialty.models';

const { specialty: PHOTOGRAPHER } = findSpecialty(CUBS_CATALOG, 'fotografo')!;

/** Edición de Lobatos con las fichas indicadas en lugar de Fotógrafo. */
const edition = (
  specialties: readonly Specialty[],
  over: Partial<BranchCatalog> = {},
): BranchCatalog => ({
  ...CUBS_CATALOG,
  categories: CUBS_CATALOG.categories.map((category) => ({
    ...category,
    specialties: [
      ...category.specialties.filter(({ id }) => id !== PHOTOGRAPHER.id),
      ...specialties.filter((item) => item.category === category.id),
    ],
  })),
  ...over,
});

const RENAMED = edition([{ ...PHOTOGRAPHER, slug: 'fotografia', name: 'Fotografía' }], {
  aliases: [{ slug: 'fotografo', targetSlug: 'fotografia' }],
});
const RECLASSIFIED = edition([{ ...PHOTOGRAPHER, category: 'science-technology' }]);
const RETIRED = edition([], {
  aliases: [{ slug: 'camarografo', targetSlug: 'fotografo' }],
  retired: [{ id: PHOTOGRAPHER.id, slug: 'fotografo', name: 'Fotógrafo' }],
});

const OLD_URL = '/especialidades/lobatos/fotografo';
const NEW_URL = '/especialidades/lobatos/fotografia';

/** Inicia la aplicación con una edición de Lobatos, como al abrir un enlace o recargar. */
async function start(cubs: BranchCatalog = CUBS_CATALOG) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(),
      provideHttpClientTesting(),
    ],
  });
  const catalog = TestBed.inject(SpecialtyCatalogService);
  const loadBranch = catalog.loadBranch.bind(catalog);
  vi.spyOn(catalog, 'loadBranch').mockImplementation((branch) =>
    branch === 'CUBS' ? Promise.resolve(cubs) : loadBranch(branch),
  );
  const harness = await RouterTestingHarness.create();
  const root = () => harness.routeNativeElement!;
  const all = <T extends HTMLElement>(id: string) =>
    Array.from(root().querySelectorAll<T>(`[data-testid="${id}"]`));
  const settle = (id: string) =>
    vi.waitFor(() => {
      harness.detectChanges();
      expect(all(id).length).toBeGreaterThan(0);
    });
  return {
    root,
    all,
    settle,
    url: () => TestBed.inject(Router).url,
    async open(path: string, id = 'requirement') {
      await harness.navigateByUrl(path);
      await settle(id);
    },
    marks: () => all<HTMLInputElement>('requirement-mark').map((box) => box.checked),
  };
}

/** Marca dos requisitos en la edición publicada antes del cambio. */
async function markBeforeChange(): Promise<void> {
  const page = await start();
  await page.open(OLD_URL);
  page.all('requirement-mark')[0]!.click();
  page.all('requirement-mark')[3]!.click();
}

const MARKED = [true, false, false, true, false, false, false];

describe('continuidad de los enlaces al actualizar el catálogo', () => {
  beforeAll(preloadSpecialtyRoutes, 30_000);

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('una ficha reclasificada conserva su dirección y sus marcas', async () => {
    await markBeforeChange();
    const page = await start(RECLASSIFIED);
    await page.open(OLD_URL);
    expect(page.url()).toBe(OLD_URL);
    expect(page.all('specialty-category')[0]!.textContent).toContain('Tecnología');
    expect(page.marks()).toEqual(MARKED);
  });

  it('la dirección anterior abre la ficha vigente con sus marcas, y la nueva también', async () => {
    await markBeforeChange();
    for (const url of [OLD_URL, NEW_URL]) {
      const page = await start(RENAMED);
      await page.open(url);
      expect(page.url()).toBe(NEW_URL);
      expect(page.root().querySelector('h1')?.textContent?.trim()).toBe('Fotografía');
      expect(page.marks()).toEqual(MARKED);
      expect(document.title).toContain('Fotografía');
    }
  });

  it('la redirección conserva los parámetros y el fragmento del enlace', async () => {
    const page = await start(RENAMED);
    await page.open(`${OLD_URL}?origen=qr#requisitos`);
    expect(page.url()).toBe(`${NEW_URL}?origen=qr#requisitos`);
  });

  it('atrás vuelve a la página previa y no a la dirección anterior', async () => {
    const page = await start(RENAMED);
    TestBed.inject(Router).setUpLocationChangeListener();
    await page.open('/especialidades/lobatos', 'specialty-card');
    await page.open(OLD_URL);
    expect(page.url()).toBe(NEW_URL);
    TestBed.inject(Location).back();
    await page.settle('branch-count');
    expect(page.url()).toBe('/especialidades/lobatos');
  });

  it('redirige también desde otra ficha ya abierta', async () => {
    const page = await start(RENAMED);
    await page.open('/especialidades/lobatos/cabuyeria');
    await page.open(OLD_URL);
    await vi.waitFor(() => expect(page.url()).toBe(NEW_URL));
  });

  it('el alias de una rama no afecta a la homónima de la otra', async () => {
    const page = await start(RENAMED);
    await page.open('/especialidades/exploradores/fotografo');
    expect(page.url()).toBe('/especialidades/exploradores/fotografo');
    expect(page.all('requirement')).toHaveLength(6);
  });

  it.each([OLD_URL, '/especialidades/lobatos/camarografo'])(
    '%s avisa del retiro y ofrece el catálogo de la rama',
    async (url) => {
      const page = await start(RETIRED);
      await page.open(url, 'specialty-retired');
      expect(page.url()).toBe(OLD_URL);
      expect(page.root().textContent).toContain('Fotógrafo');
      expect(page.all('specialty-not-found')).toHaveLength(0);
      expect(page.all('requirement')).toHaveLength(0);
      expect(page.all('state-card-cta')[0]!.getAttribute('href')).toBe('/especialidades/lobatos');
      expect(document.title).toBe(retiredTitle({ name: 'Fotógrafo' }, { name: 'Lobatos' }));
    },
  );

  it('una ficha retirada no figura en la galería, el recuento, la búsqueda ni las sugerencias', async () => {
    const total = CUBS_CATALOG.categories.flatMap((category) => category.specialties).length;
    const page = await start(RETIRED);
    const links = () => page.all('specialty-card').map((card) => card.getAttribute('href'));

    await page.open('/especialidades/lobatos', 'specialty-card');
    expect(links()).toHaveLength(total - 1);
    expect(links()).not.toContain(OLD_URL);
    expect(page.all('branch-count')[0]!.textContent).toContain(String(total - 1));

    const found = buildGallery(
      RETIRED,
      { category: null, search: 'fotógrafo', progress: null },
      () => 'not-started',
    );
    expect(
      found.groups.flatMap(({ specialties }) => specialties).map(({ id }) => id),
    ).not.toContain(PHOTOGRAPHER.id);

    for (const { slug } of RETIRED.categories.find(({ id }) => id === PHOTOGRAPHER.category)!
      .specialties) {
      await page.open(`/especialidades/lobatos/${slug}`);
      expect(links()).not.toContain(OLD_URL);
    }
  });
});
