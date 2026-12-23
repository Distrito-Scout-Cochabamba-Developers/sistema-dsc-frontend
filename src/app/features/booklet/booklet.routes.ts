/** Rutas diferidas (lazy loaded) del dominio de cuadernillo y vínculos de asesoría. */
import { Routes } from '@angular/router';

import { unsavedReviewGuard } from './unsaved-review.guard';

/** Rutas de «Mi cuadernillo» (`/formacion/cuadernillo`) y de los envíos de cada cuadernillo. */
export const BOOKLET_ROUTES: Routes = [
  {
    path: '',
    title: 'Mi cuadernillo | DSC',
    loadComponent: () => import('./my-booklet-page').then((m) => m.MyBookletPage),
  },
  {
    path: ':id/envios',
    title: 'Envíos del cuadernillo | DSC',
    loadComponent: () => import('./submissions-page').then((m) => m.SubmissionsPage),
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

/** Rutas de «Mis revisiones» (`/formacion/revisiones` y `/formacion/revisiones/:submissionId`). */
export const REVIEWS_ROUTES: Routes = [
  {
    path: '',
    title: 'Mis revisiones | DSC',
    loadComponent: () => import('./review-assignments-page').then((m) => m.ReviewAssignmentsPage),
  },
  {
    path: ':submissionId',
    title: 'Revisión del envío | DSC',
    canDeactivate: [unsavedReviewGuard],
    loadComponent: () => import('./submission-review-page').then((m) => m.SubmissionReviewPage),
  },
];

/** Rutas del panel de seguimiento y detalle del cuadernillo (`/formacion/seguimiento` y `/formacion/seguimiento/:id`). */
export const BOOKLET_TRACKING_ROUTES: Routes = [
  {
    path: '',
    title: 'Seguimiento de cuadernillos | DSC',
    loadComponent: () => import('./booklet-tracking-page').then((m) => m.BookletTrackingPage),
  },
  {
    path: ':id',
    title: 'Detalle del cuadernillo | DSC',
    loadComponent: () => import('./booklet-detail-page').then((m) => m.BookletDetailPage),
  },
];

/** Rutas de «Confirmación de niveles» (`/formacion/confirmacion-niveles`). */
export const LEVEL_CONFIRMATIONS_ROUTES: Routes = [
  {
    path: '',
    title: 'Confirmación de niveles | DSC',
    loadComponent: () =>
      import('./level-confirmations-page').then((m) => m.LevelConfirmationsPage),
  },
];
