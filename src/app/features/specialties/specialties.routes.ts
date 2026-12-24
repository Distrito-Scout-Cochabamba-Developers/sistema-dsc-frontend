import { Routes } from '@angular/router';

/** Rutas públicas de `/especialidades`; `:rama` y `:slug` llegan a la ficha como inputs. */
export const SPECIALTIES_ROUTES: Routes = [
  {
    path: ':rama/:slug',
    loadComponent: () => import('./specialty-page').then((m) => m.SpecialtyPage),
  },
];
