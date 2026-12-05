/**
 * Rutas diferidas (lazy loaded) de "Mi historial formativo".
 */
import { Routes } from '@angular/router';

export const TRAINING_HISTORY_ROUTES: Routes = [
  {
    path: '',
    title: 'Mi historial formativo | DSC',
    loadComponent: () => import('./training-history-page').then((m) => m.TrainingHistoryPage),
  },
];
