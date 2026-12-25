import type { Routes } from '@angular/router';

import { TITLE_SET_BY_PAGE } from '@core/services/page-title.strategy';

import { findBranch } from './services/specialty-catalog.service';
import { branchTitle } from './specialty-previews';

/** Rutas públicas de `/especialidades`; `:rama` y `:slug` llegan a las páginas como inputs. */
export const SPECIALTIES_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: branchTitle(),
    loadComponent: () => import('./branches-page').then((m) => m.BranchesPage),
  },
  {
    path: ':rama',
    title: ({ paramMap }) => branchTitle(findBranch(paramMap.get('rama') ?? '')),
    loadComponent: () => import('./branch-page').then((m) => m.BranchPage),
  },
  {
    // El título llega con la ficha, para no retrasar la navegación.
    path: ':rama/:slug',
    title: TITLE_SET_BY_PAGE,
    loadComponent: () => import('./specialty-page').then((m) => m.SpecialtyPage),
  },
];
