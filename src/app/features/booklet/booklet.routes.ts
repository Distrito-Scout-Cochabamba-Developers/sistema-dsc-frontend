/** Rutas diferidas (lazy loaded) del dominio de cuadernillo y vínculos de asesoría. */
import { Routes } from '@angular/router';

/** Rutas de «Mi cuadernillo» (`/formacion/cuadernillo`). */
export const BOOKLET_ROUTES: Routes = [
  {
    path: '',
    title: 'Mi cuadernillo | DSC',
    loadComponent: () => import('./my-booklet-page').then((m) => m.MyBookletPage),
  },
];

/** Rutas de «Mis asesorías» (`/formacion/asesorias`). */
export const ADVISORIES_ROUTES: Routes = [
  {
    path: '',
    title: 'Mis asesorías | DSC',
    loadComponent: () => import('./advisories-page').then((m) => m.AdvisoriesPage),
  },
];

/** Rutas de «Vínculos de asesoría» (`/formacion/vinculos`). */
export const ADVISORY_HISTORY_ROUTES: Routes = [
  {
    path: '',
    title: 'Vínculos de asesoría | DSC',
    loadComponent: () => import('./advisory-history-page').then((m) => m.AdvisoryHistoryPage),
  },
];
