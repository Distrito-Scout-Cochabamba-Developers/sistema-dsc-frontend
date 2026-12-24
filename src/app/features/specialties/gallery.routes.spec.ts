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
import { SpecialtyCatalog, listSpecialties } from './services/specialty-catalog';
import type { BranchCatalog } from './specialty.models';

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
    });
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
    '/especialidades/$slug muestra solo sus fichas, todas y en orden',
    async ({ slug, catalog }) => {
      await open(`/especialidades/${slug}`, 'specialty-card');

      const specialties = listSpecialties(catalog);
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
        listSpecialties(SCOUTS_CATALOG).map((item) => `/especialidades/exploradores/${item.slug}`),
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
      await settle('specialty-card');

      expect(back).toHaveBeenCalledOnce();
      expect(url()).toBe('/especialidades/lobatos');
    });

    it('navega a su galería si se abrió por enlace directo', async () => {
      const back = vi.spyOn(TestBed.inject(Location), 'back');
      await open('/especialidades/lobatos/fotografo', 'requirement');
      all('back-link')[0]!.click();
      await settle('specialty-card');

      expect(back).not.toHaveBeenCalled();
      expect(url()).toBe('/especialidades/lobatos');
    });
  });
});
