/** Rutas diferidas (lazy loaded) de "Mi cuadernillo". */
import { Routes } from '@angular/router';

export const BOOKLET_ROUTES: Routes = [
  {
    path: '',
    title: 'Mi cuadernillo | DSC',
    loadComponent: () => import('./my-booklet-page').then((m) => m.MyBookletPage),
  },
];
