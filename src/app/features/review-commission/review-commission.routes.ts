/** Rutas diferidas (lazy loaded) de la Comisión Revisora. */
import { Routes } from '@angular/router';

import { roleGuard } from '@core/guards/role.guard';
import { BOOKLET_SUPERVISION_ROLES } from '@core/models/auth-roles';

export const REVIEW_COMMISSION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Comisión Revisora | DSC',
    canActivate: [roleGuard(...BOOKLET_SUPERVISION_ROLES)],
    loadComponent: () => import('./review-commission-page').then((m) => m.ReviewCommissionPage),
  },
  {
    // El invitado no tiene un rol de acceso: la API solo devuelve sus propias invitaciones.
    path: 'invitacion',
    title: 'Invitación a la Comisión Revisora | DSC',
    loadComponent: () =>
      import('./commission-invitation-page').then((m) => m.CommissionInvitationPage),
  },
];
