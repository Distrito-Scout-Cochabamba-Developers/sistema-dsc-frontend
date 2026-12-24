import type { ResolveFn, Routes } from '@angular/router';

import { findBranch } from './services/specialty-catalog';

const branchTitle: ResolveFn<string> = ({ paramMap }) => {
  const branch = findBranch(paramMap.get('rama') ?? '');
  return branch ? `Especialidades de ${branch.name} | DSC` : 'Especialidades | DSC';
};

/** Rutas públicas de `/especialidades`; `:rama` y `:slug` llegan a las páginas como inputs. */
export const SPECIALTIES_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Especialidades | DSC',
    loadComponent: () => import('./branches-page').then((m) => m.BranchesPage),
  },
  {
    path: ':rama',
    title: branchTitle,
    loadComponent: () => import('./branch-page').then((m) => m.BranchPage),
  },
  {
    path: ':rama/:slug',
    title: branchTitle,
    loadComponent: () => import('./specialty-page').then((m) => m.SpecialtyPage),
  },
];
