/**
 * Rutas diferidas (lazy loaded) de "Mis módulos y niveles" y del historial formativo de otros
 * dirigentes para los roles lectores.
 */
import { Routes } from '@angular/router';

export const TRAINING_HISTORY_ROUTES: Routes = [
  {
    path: '',
    title: 'Mis módulos y niveles | DSC',
    loadComponent: () => import('./training-history-page').then((m) => m.TrainingHistoryPage),
  },
];

/** Búsqueda de dirigentes e historial ajeno; `app.routes.ts` las protege con `roleGuard`. */
export const LEADER_TRAINING_HISTORY_ROUTES: Routes = [
  {
    path: '',
    title: 'Módulos y niveles de dirigentes | DSC',
    loadComponent: () => import('./leader-search-page').then((m) => m.LeaderSearchPage),
  },
  {
    path: ':personId/historial',
    title: 'Módulos y niveles del dirigente | DSC',
    loadComponent: () =>
      import('./leader-training-history-page').then((m) => m.LeaderTrainingHistoryPage),
  },
  {
    path: ':personId/niveles',
    title: 'Niveles del dirigente | DSC',
    loadComponent: () =>
      import('./leader-training-levels-page').then((m) => m.LeaderTrainingLevelsPage),
  },
];
