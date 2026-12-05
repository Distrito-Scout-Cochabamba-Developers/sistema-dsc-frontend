/**
 * Rutas diferidas (lazy loaded) de "Mi historial" en el perfil del dirigente.
 */
import { Routes } from '@angular/router';

export const BRANCH_HISTORY_ROUTES: Routes = [
  {
    path: '',
    title: 'Mi historial | DSC',
    loadComponent: () => import('./branch-history-page').then((m) => m.BranchHistoryPage),
  },
];
