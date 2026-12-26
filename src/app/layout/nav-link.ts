import { type Signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type IsActiveMatchOptions, NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

/** Enlace de la navegación del shell. */
export interface NavLink {
  /** Ruta absoluta del enlace. */
  readonly path: string;
  /** Texto visible, según el vocabulario de `GLOSSARY.md`. */
  readonly label: string;
  /** Si es `true`, solo se marca activo en la ruta exacta (no en sus subrutas). */
  readonly exact?: boolean;
}

const EXACT_PATH_MATCH: IsActiveMatchOptions = {
  paths: 'exact',
  queryParams: 'ignored',
  fragment: 'ignored',
  matrixParams: 'ignored',
};

const SUBSET_PATH_MATCH: IsActiveMatchOptions = { ...EXACT_PATH_MATCH, paths: 'subset' };

/** Opciones de `routerLinkActive` para un enlace; ignoran query params y fragmento. */
export function linkMatchOptions({ exact }: NavLink): IsActiveMatchOptions {
  return exact ? EXACT_PATH_MATCH : SUBSET_PATH_MATCH;
}

/** Indica si alguno de los enlaces lleva a la página abierta, con el criterio de {@link linkMatchOptions}. */
export function hasActiveLink(links: readonly NavLink[], currentPath: string): boolean {
  return links.some(
    ({ path, exact }) => currentPath === path || (!exact && currentPath.startsWith(`${path}/`)),
  );
}

/** Ruta abierta, sin query params ni fragmento. Requiere contexto de inyección. */
export function injectCurrentPath(): Signal<string> {
  const router = inject(Router);
  const currentPath = (): string => router.url.split(/[?#]/, 1)[0] ?? router.url;
  return toSignal(
    router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(currentPath),
    ),
    { initialValue: currentPath() },
  );
}
