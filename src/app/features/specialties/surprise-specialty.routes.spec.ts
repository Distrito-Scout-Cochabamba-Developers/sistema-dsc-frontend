import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from '../../app.routes';
import { CUBS_CATALOG } from './data/cubs/cubs.catalog';
import { SCOUTS_CATALOG } from './data/scouts/scouts.catalog';
import { RANDOM_SOURCE } from './services/random-specialty';
import { SpecialtyCatalogService, listSpecialties } from './services/specialty-catalog.service';
import { preloadSpecialtyRoutes } from './specialties-routes.testing';
import type { BranchCatalog } from './specialty.models';

/** Mayor valor que puede devolver `Math.random`. */
const HIGHEST_RANDOM = 1 - Number.EPSILON / 2;

describe('abrir una especialidad al azar', () => {
  beforeAll(preloadSpecialtyRoutes, 30_000);

  let harness: RouterTestingHarness;
  let random: number;

  beforeEach(async () => {
    sessionStorage.clear();
    localStorage.clear();
    random = 0;
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: RANDOM_SOURCE, useValue: () => random },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  const find = (id: string) =>
    harness.routeNativeElement!.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  const url = () => TestBed.inject(Router).url;

  async function open(path: string, id: string): Promise<void> {
    await harness.navigateByUrl(path);
    await settle(id);
  }

  async function settle(id: string): Promise<void> {
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(find(id)).not.toBeNull();
    });
  }

  async function surprise(gallery: string, value: number): Promise<string> {
    random = value;
    await open(gallery, 'surprise-me');
    find('surprise-me')!.querySelector('button')!.click();
    await settle('requirement');
    return url();
  }

  /** Lobatos con las primeras `size` fichas en una sola categoría y las siguientes retiradas. */
  function serveCubs(size: number): void {
    const pool = listSpecialties(CUBS_CATALOG);
    const catalog: BranchCatalog = {
      ...CUBS_CATALOG,
      categories: CUBS_CATALOG.categories.map((category, index) => ({
        ...category,
        specialties: index === 0 ? pool.slice(0, size) : [],
      })),
      retired: pool.slice(size, size + 3).map(({ id, slug, name }) => ({ id, slug, name })),
    };
    vi.spyOn(TestBed.inject(SpecialtyCatalogService), 'loadBranch').mockResolvedValue(catalog);
  }

  it.each([
    { slug: 'lobatos', catalog: CUBS_CATALOG },
    { slug: 'exploradores', catalog: SCOUTS_CATALOG },
  ])('en $slug alcanza de la primera a la última ficha de la rama', async ({ slug, catalog }) => {
    const specialties = listSpecialties(catalog);

    expect(await surprise(`/especialidades/${slug}`, 0)).toBe(
      `/especialidades/${slug}/${specialties[0]!.slug}`,
    );
    expect(await surprise(`/especialidades/${slug}`, HIGHEST_RANDOM)).toBe(
      `/especialidades/${slug}/${specialties.at(-1)!.slug}`,
    );
  });

  it('reparte el azar por igual entre las fichas publicadas, sin las retiradas', async () => {
    serveCubs(3);
    const [first, second, third] = listSpecialties(CUBS_CATALOG).map(
      ({ slug }) => `/especialidades/lobatos/${slug}`,
    );

    const opened: string[] = [];
    for (const value of [0.33, 0.34, 0.66, 0.67, HIGHEST_RANDOM]) {
      opened.push(await surprise('/especialidades/lobatos', value));
    }
    expect(opened).toEqual([first, second, second, third, third]);
  });

  it.each([0, 0.5, HIGHEST_RANDOM])('con una sola candidata abre esa (azar %d)', async (value) => {
    serveCubs(1);

    expect(await surprise('/especialidades/lobatos', value)).toBe(
      `/especialidades/lobatos/${listSpecialties(CUBS_CATALOG)[0]!.slug}`,
    );
  });

  it('sin candidatas no ofrece la acción', async () => {
    serveCubs(0);
    await open('/especialidades/lobatos', 'branch-not-found');

    expect(find('surprise-me')).toBeNull();
  });

  it('elige entre toda la rama aunque los filtros no dejen ninguna ficha a la vista', async () => {
    const last = listSpecialties(CUBS_CATALOG).at(-1)!;
    const filtered = '/especialidades/lobatos?categoria=arts-expression&buscar=zzzz';
    await open(filtered, 'search-empty');

    expect(await surprise(filtered, HIGHEST_RANDOM)).toBe(`/especialidades/lobatos/${last.slug}`);
  });
});
