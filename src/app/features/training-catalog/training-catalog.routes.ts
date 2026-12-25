/**
 * Rutas lazy del catálogo de módulos administrativo de módulos.
 */
import { Routes } from '@angular/router';

export const TRAINING_CATALOG_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./training-catalog-page').then((m) => m.TrainingCatalogPage),
  },
];

export const FACILITIES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./facilities-page').then((m) => m.FacilitiesPage),
  },
];

export const SCHEDULED_MODULES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./scheduled-modules-page').then((m) => m.ScheduledModulesPage),
  },
];
