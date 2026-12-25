import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, TitleStrategy, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { PageTitleStrategy } from '@core/services/page-title.strategy';

import { routes } from '../../app.routes';
import { SpecialtyCatalogService, findSpecialty } from './services/specialty-catalog.service';
import { preloadSpecialtyRoutes } from './specialties-routes.testing';

/** Abre una URL con las rutas reales de la aplicación, sin sesión, y espera a que cargue la ficha. */
async function open(url: string): Promise<HTMLElement> {
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  await settle(harness);
  return harness.routeNativeElement!;
}

async function settle(harness: RouterTestingHarness): Promise<void> {
  await vi.waitFor(() => {
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('[data-testid="skeleton"]')).toBeNull();
    expect(harness.routeNativeElement!.querySelector('app-specialty-page')).not.toBeNull();
  });
}

const all = (root: HTMLElement, id: string) =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`));
const text = (root: HTMLElement, id: string) => all(root, id)[0]?.textContent?.trim();

describe('ficha pública de especialidad', () => {
  beforeAll(preloadSpecialtyRoutes, 30_000);

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: TitleStrategy, useExisting: PageTitleStrategy },
      ],
    });
  });

  it('muestra Fotógrafo de Lobatos dentro del shell y sin sesión', async () => {
    const root = await open('/especialidades/lobatos/fotografo');

    expect(root.querySelector('main app-specialty-page')).not.toBeNull();
    expect(root.querySelectorAll('h1')).toHaveLength(1);
    expect(root.querySelector('h1')?.textContent?.trim()).toBe('Fotógrafo');
    expect(text(root, 'specialty-branch')).toBe('Lobatos');
    expect(text(root, 'specialty-category')).toBe('Arte y Expresión');
    expect(text(root, 'specialty-description')).toContain('capturar momentos');
    expect(all(root, 'specialty-badge')[0]?.getAttribute('src')).toBe(
      '/assets/especialidades/lobatos/fotografo.svg',
    );
    const requirements = all(root, 'requirement');
    expect(requirements).toHaveLength(7);
    expect(requirements[0]?.textContent).toContain('partes básicas de una cámara');
    expect(requirements[6]?.textContent).toContain('pequeña exhibición');
    expect(all(root, 'requirement-title')).toHaveLength(0);
    expect(text(root, 'requirement-count')).toContain('7');
    expect(all(root, 'leader-invitation')).toHaveLength(1);
  });

  it('muestra Fotógrafo de Exploradores con los títulos de sus seis requisitos', async () => {
    const root = await open('/especialidades/exploradores/fotografo');

    expect(text(root, 'specialty-branch')).toBe('Exploradores');
    expect(text(root, 'specialty-category')).toBe('Ciencia y Tecnología');
    expect(all(root, 'specialty-badge')[0]?.getAttribute('src')).toBe(
      '/assets/especialidades/exploradores/fotografo.svg',
    );
    expect(all(root, 'requirement-title').map((el) => el.textContent?.trim())).toEqual([
      'Conocimiento de la Cámara',
      'Composición Fotográfica',
      'Proyecto de Fotografía Temática',
      'Edición de Imágenes',
      'Cuidado del Equipo Fotográfico',
      'Exposición de Fotografía',
    ]);
    expect(text(root, 'requirement-count')).toContain('6');
  });

  it.each(['lobatos', 'exploradores'])('la ficha de %s no enlaza a su homónima', async (branch) => {
    const root = await open(`/especialidades/${branch}/fotografo`);
    const links = Array.from(root.querySelectorAll('app-specialty-page a'));
    expect(links.filter((a) => a.getAttribute('href')?.includes('fotografo'))).toHaveLength(0);
  });

  it.each([
    '/especialidades/lobatos/no-existe',
    '/especialidades/rovers/fotografo',
    '/especialidades/cubs/fotografo',
  ])('%s no muestra datos de ninguna rama', async (url) => {
    const root = await open(url);
    expect(all(root, 'specialty-not-found')).toHaveLength(1);
    expect(all(root, 'specialty-branch')).toHaveLength(0);
    expect(all(root, 'requirement')).toHaveLength(0);
  });

  it.each([
    ['/especialidades/lobatos/no-existe', '/especialidades/lobatos'],
    ['/especialidades/rovers/fotografo', '/especialidades'],
  ])('%s ofrece seguir en %s', async (url, target) => {
    const root = await open(url);
    expect(all(root, 'state-card-cta')[0]?.getAttribute('href')).toBe(target);
  });

  it('cambia de ficha al navegar entre ramas sin conservar la anterior', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/especialidades/lobatos/fotografo');
    await settle(harness);
    await harness.navigateByUrl('/especialidades/exploradores/fotografo');
    await settle(harness);
    expect(all(harness.routeNativeElement!, 'requirement')).toHaveLength(6);
  });

  it('Pionerías de Lobatos lleva a Cabuyería de su rama y se puede volver, sin tocar las marcas', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/especialidades/lobatos/pionerias');
    await settle(harness);
    const root = harness.routeNativeElement!;
    const heading = () => root.querySelector('h1')?.textContent?.trim();
    const marks = () =>
      all(root, 'requirement-mark').map((mark) => (mark as HTMLInputElement).checked);
    all(root, 'requirement-mark')[2]!.click();
    harness.detectChanges();
    const ownMarks = [false, false, true, false, false];
    expect(marks()).toEqual(ownMarks);

    const links = all(root, 'prerequisite-link');
    expect(links).toHaveLength(1);
    expect(links[0]!.textContent).toContain('Cabuyería');
    expect(links[0]!.getAttribute('href')).toBe('/especialidades/lobatos/cabuyeria');
    expect(links[0]!.querySelector('img')?.getAttribute('src')).toBe(
      '/assets/especialidades/lobatos/cabuyeria.svg',
    );
    const requirements = all(root, 'requirement');
    expect(requirements).toHaveLength(5);
    expect(requirements[0]!.textContent).toContain('especialidad de cabuyería');
    expect(
      links[0]!.compareDocumentPosition(requirements[0]!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    TestBed.inject(Router).setUpLocationChangeListener();
    links[0]!.click();
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(heading()).toBe('Cabuyería');
    });
    expect(TestBed.inject(Router).url).toBe('/especialidades/lobatos/cabuyeria');
    expect(all(root, 'prerequisite-link')).toHaveLength(0);
    expect(marks()).not.toContain(true);

    TestBed.inject(Location).back();
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(heading()).toBe('Pionerías');
    });
    expect(all(root, 'requirement')).toHaveLength(5);
    expect(all(root, 'prerequisite-link')).toHaveLength(1);
    expect(marks()).toEqual(ownMarks);
  });

  it('Construcciones Pioneras no exige Cabuyería por mencionar nudos', async () => {
    const root = await open('/especialidades/exploradores/construcciones-pioneras');

    expect(all(root, 'requirement').some((el) => /nudos/i.test(el.textContent ?? ''))).toBe(true);
    expect(all(root, 'prerequisite-notice')).toHaveLength(0);
    expect(root.querySelectorAll('app-specialty-checklist a[href*="cabuyeria"]')).toHaveLength(0);
  });

  it('Fotógrafo de Lobatos sugiere fichas de su rama, con insignia y nombre, que se pueden abrir', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/especialidades/lobatos/fotografo');
    await settle(harness);
    const root = harness.routeNativeElement!;
    const cards = all(all(root, 'related-specialties')[0]!, 'specialty-card');
    const paths = cards.map((card) => card.getAttribute('href')!);

    expect(new Set(paths).size).toBe(3);
    for (const [index, path] of paths.entries()) {
      expect(path).toMatch(/^\/especialidades\/lobatos\/(?!fotografo$)/);
      expect(all(cards[index]!, 'specialty-badge')).toHaveLength(1);
    }

    const name = cards[0]!.textContent!.trim();
    cards[0]!.click();
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(root.querySelector('h1')?.textContent?.trim()).toBe(name);
    });
    expect(TestBed.inject(Router).url).toBe(paths[0]);
  });

  it('sin especialidades relacionadas no muestra la sección', async () => {
    const catalog = TestBed.inject(SpecialtyCatalogService);
    const cubs = await catalog.loadBranch('CUBS');
    const { specialty, category } = findSpecialty(cubs, 'fotografo')!;
    vi.spyOn(catalog, 'loadBranch').mockResolvedValue({
      ...cubs,
      categories: [{ ...category, specialties: [specialty] }],
    });
    const root = await open('/especialidades/lobatos/fotografo');

    expect(all(root, 'requirement')).toHaveLength(7);
    expect(all(root, 'related-specialties')).toHaveLength(0);
  });

  it('el título del documento sigue a la ficha, a la rama y a una ficha inexistente', async () => {
    const harness = await RouterTestingHarness.create();
    const titleAt = async (url: string) => {
      await harness.navigateByUrl(url);
      await vi.waitFor(() => {
        harness.detectChanges();
        expect(harness.routeNativeElement!.querySelector('[data-testid="skeleton"]')).toBeNull();
      });
      return document.title;
    };
    const cubs = await titleAt('/especialidades/lobatos/fotografo');
    expect(cubs).toMatch(/Fotógrafo.*Lobatos/);
    expect(await titleAt('/especialidades/lobatos/fotografo?q=1')).toBe(cubs);
    expect(await titleAt('/especialidades/exploradores/fotografo')).toMatch(
      /Fotógrafo.*Exploradores/,
    );
    const branch = await titleAt('/especialidades/lobatos');
    expect(branch).not.toContain('Fotógrafo');
    await titleAt('/especialidades/exploradores/fotografo');
    expect(await titleAt('/especialidades/lobatos/no-existe')).toBe(branch);
    await titleAt('/especialidades/exploradores/fotografo');
    expect(await titleAt('/auth/login')).not.toContain('Fotógrafo');
  });

  it('si el contenido no carga, permite reintentar', async () => {
    const catalog = TestBed.inject(SpecialtyCatalogService);
    vi.spyOn(catalog, 'loadBranch').mockRejectedValueOnce(
      new TypeError('Failed to fetch dynamically imported module'),
    );
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/especialidades/lobatos/fotografo');
    await settle(harness);
    const root = harness.routeNativeElement!;
    expect(all(root, 'requirement')).toHaveLength(0);

    root.querySelector<HTMLButtonElement>('[data-testid="specialty-error"] button')!.click();
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(all(root, 'requirement')).toHaveLength(7);
    });
  });
});
