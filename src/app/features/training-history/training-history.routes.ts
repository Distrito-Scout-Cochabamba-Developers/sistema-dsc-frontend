/**
 * Rutas diferidas (lazy loaded) de "Mi historial formativo" y del historial formativo de otros
 * dirigentes para los roles lectores.
 */
import { Routes } from '@angular/router';

export const TRAINING_HISTORY_ROUTES: Routes = [
  {
    path: '',
    title: 'Mi historial formativo | DSC',
    loadComponent: () => import('./training-history-page').then((m) => m.TrainingHistoryPage),
  },
];

/** Búsqueda de dirigentes e historial ajeno; `app.routes.ts` las protege con `roleGuard`. */
export const LEADER_TRAINING_HISTORY_ROUTES: Routes = [
  {
    path: '',
    title: 'Historial formativo de dirigentes | DSC',
    loadComponent: () => import('./leader-search-page').then((m) => m.LeaderSearchPage),
  },
  {
    path: ':personId/historial',
    title: 'Historial formativo del dirigente | DSC',
    loadComponent: () =>
      import('./leader-training-history-page').then((m) => m.LeaderTrainingHistoryPage),
  },
];
