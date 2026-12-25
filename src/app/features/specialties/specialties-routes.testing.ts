import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import type { RouterTestingHarness } from '@angular/router/testing';
import { expect, vi } from 'vitest';

/**
 * Descarga antes de las pruebas de rutas todo lo que la app carga en diferido.
 *
 * Sin esto, la primera prueba de cada archivo paga esa carga dentro de su límite de tiempo y falla
 * de forma intermitente cuando la suite completa ocupa la máquina.
 */
export async function preloadSpecialtyRoutes(): Promise<void> {
  await Promise.all([
    import('@layout/main-layout/main-layout'),
    import('./branches-page'),
    import('./branch-page'),
    import('./specialty-page'),
    import('./data/cubs/cubs.catalog'),
    import('./data/scouts/scouts.catalog'),
  ]);
}

/**
 * Acciones comunes de las pruebas de rutas sobre la página abierta.
 *
 * @param harness - Se lee en cada acción: puede asignarse después, en el `beforeEach`.
 */
export function routePage(harness: () => RouterTestingHarness) {
  const root = () => harness().routeNativeElement!;
  const all = <T extends HTMLElement>(id: string) =>
    Array.from(root().querySelectorAll<T>(`[data-testid="${id}"]`));

  /** Espera a que haya algún elemento con ese `data-testid`. */
  async function settle(id: string): Promise<void> {
    await vi.waitFor(() => {
      harness().detectChanges();
      expect(all(id).length).toBeGreaterThan(0);
    });
  }

  return {
    root,
    all,
    settle,
    url: () => TestBed.inject(Router).url,
    /** Navega y espera al elemento indicado. */
    async open(path: string, id: string): Promise<void> {
      await harness().navigateByUrl(path);
      await settle(id);
    },
  };
}
