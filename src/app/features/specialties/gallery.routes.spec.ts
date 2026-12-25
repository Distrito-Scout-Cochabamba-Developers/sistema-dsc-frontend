import { Location, ViewportScroller } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  NavigationEnd,
  Router,
  Scroll,
  provideRouter,
  withComponentInputBinding,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Subject } from 'rxjs';

import { routes } from '../../app.routes';
import { CUBS_CATALOG } from './data/cubs/cubs.catalog';
import { SCOUTS_CATALOG } from './data/scouts/scouts.catalog';
import { buildGallery } from './services/gallery-filters';
import { SpecialtyCatalog, listSpecialties } from './services/specialty-catalog';
import type { BranchCatalog } from './specialty.models';

/** La primera carga diferida del catálogo supera el segundo por defecto con la suite completa. */
const LAZY_LOAD_WAIT = { timeout: 4000 };

const CATALOGS = [
  { slug: 'lobatos', catalog: CUBS_CATALOG },
  { slug: 'exploradores', catalog: SCOUTS_CATALOG },
];

describe('recorrido del catálogo de especialidades', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  const root = () => harness.routeNativeElement!;
  const all = (id: string) =>
    Array.from(root().querySelectorAll<HTMLElement>(`[data-testid="${id}"]`));
  const hrefs = (id: string) => all(id).map((link) => link.getAttribute('href'));
  const url = () => TestBed.inject(Router).url;

  async function settle(id: string): Promise<void> {
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(all(id).length).toBeGreaterThan(0);
    }, LAZY_LOAD_WAIT);
  }

  async function open(path: string, id: string): Promise<void> {
    await harness.navigateByUrl(path);
    await settle(id);
  }

  function serve(cubs: BranchCatalog, scouts: BranchCatalog): void {
    vi.spyOn(TestBed.inject(SpecialtyCatalog), 'loadBranch').mockImplementation(async (code) =>
      code === 'CUBS' ? cubs : scouts,
    );
  }

  const empty = (catalog: BranchCatalog): BranchCatalog => ({
    ...catalog,
    categories: catalog.categories.map((category) => ({ ...category, specialties: [] })),
  });

  it('ofrece las ramas en orden de edad con la cantidad calculada de su catálogo', async () => {
    await open('/especialidades', 'branch-card');

    expect(hrefs('branch-card')).toEqual([
      '/especialidades/lobatos',
      '/especialidades/exploradores',
    ]);
    expect(all('branch-count').map((el) => parseInt(el.textContent!, 10))).toEqual(
      CATALOGS.map(({ catalog }) => listSpecialties(catalog).length),
    );
  });

  it('omite las ramas sin fichas', async () => {
    serve(empty(CUBS_CATALOG), SCOUTS_CATALOG);
    await open('/especialidades', 'branch-card');

    expect(hrefs('branch-card')).toEqual(['/especialidades/exploradores']);
  });

  it.each(CATALOGS)(
    '/especialidades/$slug muestra solo sus fichas, cada una una vez y por categoría',
    async ({ slug, catalog }) => {
      await open(`/especialidades/${slug}`, 'specialty-card');

      const specialties = buildGallery(catalog, { category: null, search: null }).groups.flatMap(
        (group) => group.specialties,
      );
      expect(new Set(specialties)).toEqual(new Set(listSpecialties(catalog)));
      expect(hrefs('specialty-card')).toEqual(
        specialties.map((item) => `/especialidades/${slug}/${item.slug}`),
      );
      expect(all('specialty-badge').map((img) => img.getAttribute('src'))).toEqual(
        specialties.map((item) => `/assets/especialidades/${slug}/${item.badge}`),
      );
      expect(parseInt(all('branch-count')[0]!.textContent!, 10)).toBe(specialties.length);
      expect(root().querySelectorAll('h1')).toHaveLength(1);
      expect(hrefs('back-link')).toEqual(['/especialidades']);
    },
  );

  it.each(['rovers', 'cubs', 'no-existe'])('la rama %s no muestra fichas de otra', async (slug) => {
    await open(`/especialidades/${slug}`, 'branch-not-found');

    expect(all('specialty-card')).toHaveLength(0);
    expect(hrefs('state-card-cta')).toEqual(['/especialidades']);
  });

  it('una rama sin fichas se presenta como no encontrada', async () => {
    serve(empty(CUBS_CATALOG), SCOUTS_CATALOG);
    await open('/especialidades/lobatos', 'branch-not-found');

    expect(all('specialty-card')).toHaveLength(0);
  });

  it('al cambiar de rama no conserva las fichas de la anterior', async () => {
    await open('/especialidades/lobatos', 'specialty-card');
    await open('/especialidades/exploradores', 'specialty-card');

    await vi.waitFor(() => {
      harness.detectChanges();
      expect(hrefs('specialty-card')).toEqual(
        buildGallery(SCOUTS_CATALOG, { category: null, search: null }).groups.flatMap((group) =>
          group.specialties.map((item) => `/especialidades/exploradores/${item.slug}`),
        ),
      );
    });
  });

  it.each(CATALOGS)('llega a Fotógrafo de $slug eligiendo rama e insignia', async ({ slug }) => {
    await open('/especialidades', 'branch-card');
    all('branch-card')
      .find((link) => link.getAttribute('href') === `/especialidades/${slug}`)!
      .click();
    await settle('specialty-card');
    all('specialty-card')
      .find((link) => link.getAttribute('href')?.endsWith('/fotografo'))!
      .click();
    await settle('requirement');

    expect(url()).toBe(`/especialidades/${slug}/fotografo`);
  });

  it.each([
    ['/especialidades', 'branch-card', 'branches-error'],
    ['/especialidades/lobatos', 'specialty-card', 'branch-error'],
  ])('si %s no carga, permite reintentar', async (path, content, error) => {
    vi.spyOn(TestBed.inject(SpecialtyCatalog), 'loadBranch').mockRejectedValueOnce(
      new TypeError('Failed to fetch dynamically imported module'),
    );
    await open(path, error);
    expect(all(content)).toHaveLength(0);

    all(error)[0]!.querySelector('button')!.click();
    await settle(content);
  });

  describe('filtro por categoría', () => {
    /** Reparte unas pocas fichas reales entre dos categorías, dejando las demás vacías. */
    const sample = (catalog: BranchCatalog): BranchCatalog => {
      const pool = listSpecialties(catalog);
      return {
        ...catalog,
        categories: catalog.categories.map((category) => ({
          ...category,
          specialties:
            category.id === 'arts-expression'
              ? pool.slice(0, 3)
              : category.id === 'sports'
                ? pool.slice(3, 5)
                : [],
        })),
      };
    };
    const button = (host: HTMLElement) => host.querySelector('button')!;
    const pressed = () =>
      [...all('category-all'), ...all('category-option')].map(
        (host) => button(host).getAttribute('aria-pressed') === 'true',
      );
    const slugs = () => hrefs('specialty-card').map((href) => href!.split('/').at(-1));

    async function choose(host: HTMLElement, cards: number): Promise<void> {
      button(host).click();
      await vi.waitFor(() => {
        harness.detectChanges();
        expect(all('specialty-card')).toHaveLength(cards);
        expect(TestBed.inject(Router).currentNavigation()).toBeNull();
      });
    }

    beforeEach(() => serve(sample(CUBS_CATALOG), sample(SCOUTS_CATALOG)));

    it.each(CATALOGS)(
      'en $slug muestra solo la categoría elegida y Todas recupera la galería',
      async ({ slug, catalog }) => {
        await open(`/especialidades/${slug}`, 'specialty-card');
        const complete = slugs();
        expect(complete).toHaveLength(5);
        expect(all('category-group')).toHaveLength(2);
        expect(pressed()).toEqual([true, false, false]);

        await choose(all('category-option')[1]!, 2);
        expect(new Set(slugs())).toEqual(
          new Set(
            listSpecialties(catalog)
              .slice(3, 5)
              .map((item) => item.slug),
          ),
        );
        expect(all('category-group')).toHaveLength(1);
        expect(pressed()).toEqual([false, false, true]);

        await choose(all('category-all')[0]!, 5);
        expect(slugs()).toEqual(complete);
        expect(url()).toBe(`/especialidades/${slug}`);
      },
    );

    it('conserva la categoría al volver de una ficha', async () => {
      TestBed.inject(Router).setUpLocationChangeListener();
      await open('/especialidades/lobatos', 'specialty-card');
      await choose(all('category-option')[1]!, 2);
      all('specialty-card')[0]!.click();
      await settle('requirement');
      all('back-link')[0]!.click();
      await settle('category-group');

      expect(all('specialty-card')).toHaveLength(2);
      expect(pressed()).toEqual([false, false, true]);
    });

    it('conserva los demás parámetros de la URL y no añade entradas al historial', async () => {
      await open('/especialidades/lobatos?otro=1', 'specialty-card');
      const navigate = vi.spyOn(Location.prototype, 'replaceState');
      await choose(all('category-option')[1]!, 2);

      expect(navigate).toHaveBeenCalledOnce();
      expect(TestBed.inject(Router).parseUrl(url()).queryParams).toEqual({
        otro: '1',
        categoria: 'sports',
      });
    });

    it('ignora una categoría desconocida en la URL', async () => {
      await open('/especialidades/lobatos?categoria=no-existe', 'specialty-card');

      expect(all('specialty-card')).toHaveLength(5);
      expect(pressed()).toEqual([true, false, false]);
    });
  });

  describe('búsqueda', () => {
    const field = () => root().querySelector<HTMLInputElement>('input[type="search"]')!;
    const slugs = () => hrefs('specialty-card').map((href) => href!.split('/').at(-1));
    const params = () => TestBed.inject(Router).parseUrl(url()).queryParams;

    function type(text: string): void {
      field().value = text;
      field().dispatchEvent(new Event('input'));
      harness.detectChanges();
    }

    async function urlHas(expected: Record<string, string>): Promise<void> {
      await vi.waitFor(() => {
        harness.detectChanges();
        expect(params()).toEqual(expected);
      });
    }

    it('filtra al escribir y enlaza las fichas sin los filtros', async () => {
      await open('/especialidades/lobatos', 'specialty-card');
      type('nudos');

      expect(hrefs('specialty-card')).toEqual(['/especialidades/lobatos/cabuyeria']);
      await urlHas({ buscar: 'nudos' });
      expect(slugs()).toEqual(['cabuyeria']);
    });

    it('conserva lo escrito y la categoría aunque los cambios se encadenen', async () => {
      await open('/especialidades/lobatos', 'specialty-card');
      const id = CUBS_CATALOG.categories[0]!.id;
      type('fot');
      type('foto ');
      all('category-option')[0]!.querySelector('button')!.click();
      type('foto a');

      await urlHas({ buscar: 'foto a', categoria: id });
      expect(field().value).toBe('foto a');
    });

    it('sin resultados permite borrar el texto y recupera la categoría', async () => {
      const id = CUBS_CATALOG.categories[0]!.id;
      await open(`/especialidades/lobatos?categoria=${id}`, 'specialty-card');
      const before = slugs();
      type('zzzz');
      expect(all('specialty-card')).toHaveLength(0);
      expect(all('search-empty')).toHaveLength(1);

      all('search-empty')[0]!.querySelector('button')!.click();
      harness.detectChanges();

      expect(slugs()).toEqual(before);
      expect(field().value).toBe('');
      expect(document.activeElement).toBe(field());
      await urlHas({ categoria: id });
      expect(slugs()).toEqual(before);
    });

    it('el botón del campo borra el texto y conserva el foco', async () => {
      await open('/especialidades/lobatos?buscar=nudos', 'specialty-card');
      expect(field().value).toBe('nudos');
      expect(slugs()).toEqual(['cabuyeria']);

      all('text-field-clear')[0]!.click();
      harness.detectChanges();

      expect(all('specialty-card')).toHaveLength(listSpecialties(CUBS_CATALOG).length);
      expect(all('text-field-clear')).toHaveLength(0);
      expect(document.activeElement).toBe(field());
    });

    it('conserva la búsqueda al volver de una ficha', async () => {
      TestBed.inject(Router).setUpLocationChangeListener();
      await open('/especialidades/lobatos', 'specialty-card');
      type('nudos');
      await urlHas({ buscar: 'nudos' });
      all('specialty-card')[0]!.click();
      await settle('requirement');
      all('back-link')[0]!.click();
      await settle('category-group');

      expect(field().value).toBe('nudos');
      expect(slugs()).toEqual(['cabuyeria']);
    });
  });

  describe('volver desde la ficha', () => {
    it('recupera la posición cuando la galería ya tiene contenido', async () => {
      const scroll = vi.spyOn(TestBed.inject(ViewportScroller), 'scrollToPosition');
      let resolve!: (catalog: BranchCatalog) => void;
      vi.spyOn(TestBed.inject(SpecialtyCatalog), 'loadBranch').mockReturnValue(
        new Promise((done) => (resolve = done)),
      );
      await open('/especialidades/lobatos', 'skeleton');
      const events = TestBed.inject(Router).events as Subject<unknown>;
      events.next(new Scroll(new NavigationEnd(9, '/', '/'), [0, 900], null));
      harness.detectChanges();
      expect(scroll).not.toHaveBeenCalled();

      resolve(CUBS_CATALOG);
      await settle('specialty-card');
      expect(scroll).toHaveBeenCalledExactlyOnceWith([0, 900], { behavior: 'instant' });
    });

    it('retrocede en el historial si se llegó desde la galería', async () => {
      TestBed.inject(Router).setUpLocationChangeListener();
      const back = vi.spyOn(TestBed.inject(Location), 'back');
      await open('/especialidades/lobatos', 'specialty-card');
      await open('/especialidades/lobatos/fotografo', 'requirement');
      all('back-link')[0]!.click();
      await settle('category-group');

      expect(back).toHaveBeenCalledOnce();
      expect(url()).toBe('/especialidades/lobatos');
    });

    it('navega a su galería si se abrió por enlace directo', async () => {
      const back = vi.spyOn(TestBed.inject(Location), 'back');
      await open('/especialidades/lobatos/fotografo', 'requirement');
      all('back-link')[0]!.click();
      await settle('category-group');

      expect(back).not.toHaveBeenCalled();
      expect(url()).toBe('/especialidades/lobatos');
    });
  });
});
