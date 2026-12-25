import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from '../../app.routes';
import { CUBS_CATALOG } from './data/cubs/cubs.catalog';
import { listSpecialties } from './services/branch-specialties';
import { SpecialtyProgressService } from './services/specialty-progress.service';
import { preloadSpecialtyRoutes, routePage } from './specialties-routes.testing';

const FOTOGRAFO = '/especialidades/lobatos/fotografo';
const CABUYERIA = '/especialidades/lobatos/cabuyeria';

describe('galería vacía con búsqueda y progreso combinados', () => {
  let harness: RouterTestingHarness;
  const page = routePage(() => harness);

  beforeAll(preloadSpecialtyRoutes, 30_000);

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

  function mark(slug: string): void {
    const progress = TestBed.inject(SpecialtyProgressService);
    const specialty = listSpecialties(CUBS_CATALOG).find((item) => item.slug === slug)!;
    progress.setMark(specialty, specialty.requirements[0]!.id, true);
  }

  async function press(id: string): Promise<void> {
    page.all(id)[0]!.querySelector('button')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  const hrefs = () => page.all('specialty-card').map((card) => card.getAttribute('href'));

  it('al ocultar Fotógrafo por progreso, «Ver todas» lo recupera conservando el texto y enfocando Todas', async () => {
    mark('cabuyeria');
    await page.open('/especialidades/lobatos?buscar=foto', 'specialty-card');
    expect(hrefs()).toEqual([FOTOGRAFO]);

    await press('progress-in-progress');
    expect(page.all('specialty-card')).toHaveLength(0);
    expect(page.all('progress-empty')).toHaveLength(1);
    expect(page.all('search-empty')).toHaveLength(0);
    expect(page.all('progress-empty')[0]!.textContent).toContain('En progreso');
    expect(page.all('progress-empty')[0]!.textContent).toContain('foto');
    // El filtro de progreso es privado y nunca aparece en la URL.
    expect(TestBed.inject(Router).url).toBe('/especialidades/lobatos?buscar=foto');

    await press('progress-empty');
    expect(hrefs()).toEqual([FOTOGRAFO]);
    expect(TestBed.inject(Router).url).toBe('/especialidades/lobatos?buscar=foto');
    expect(document.activeElement).toBe(page.all('progress-all')[0]!.querySelector('button'));
  });

  it('con «zzzz» y progreso activo, borrar la búsqueda conserva el progreso y devuelve el foco al buscador', async () => {
    mark('cabuyeria');
    await page.open('/especialidades/lobatos?buscar=zzzz', 'search-empty');
    await press('progress-in-progress');

    expect(page.all('search-empty')).toHaveLength(1);
    expect(page.all('progress-empty')).toHaveLength(0);
    expect(TestBed.inject(Router).url).toBe('/especialidades/lobatos?buscar=zzzz');

    await press('search-empty');
    expect(hrefs()).toEqual([CABUYERIA]);
    expect(TestBed.inject(Router).url).toBe('/especialidades/lobatos');
    expect(document.activeElement).toBe(page.root().querySelector('input[type="search"]'));
  });

  it('al quitar progreso en un vacío con categoría y búsqueda, conserva ambos filtros en la URL', async () => {
    mark('cabuyeria');
    await page.open(
      '/especialidades/lobatos?categoria=arts-expression&buscar=foto',
      'specialty-card',
    );
    await press('progress-in-progress');

    expect(page.all('progress-empty')).toHaveLength(1);
    expect(page.all('progress-empty')[0]!.textContent).toContain('Arte y Expresión');

    await press('progress-empty');
    expect(hrefs()).toEqual([FOTOGRAFO]);
    expect(TestBed.inject(Router).url).toBe(
      '/especialidades/lobatos?categoria=arts-expression&buscar=foto',
    );
  });
});
