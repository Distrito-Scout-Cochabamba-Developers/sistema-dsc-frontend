import type { Routes } from '@angular/router';

import { findBranch } from './services/specialty-catalog';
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
    // Sin `title`: la página lo pone cuando tiene la ficha, para no retrasar la navegación.
    path: ':rama/:slug',
    loadComponent: () => import('./specialty-page').then((m) => m.SpecialtyPage),
  },
];
