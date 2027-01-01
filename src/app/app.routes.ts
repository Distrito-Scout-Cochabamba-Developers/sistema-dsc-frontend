/**
 * Rutas raíz de la aplicación.
 * Las features se cargan de forma diferida; no importar features de forma eager.
 * Auth vive fuera del shell para coincidir con el login a pantalla completa.
 * `/admin/modulos`, `/admin/programaciones` y `/admin/lugares` usan `authGuard` + `roleGuard` (ADMIN / DISTRICT_SECRETARY / ADULT_RESOURCES_COORDINATOR).
 * `/perfil/historial` (Mi historial de rama) y `/formacion/asistencia` solo exigen `authGuard`: el
 * Disertante no tiene rol y la API filtra sus sesiones. `/formacion/historial` (Mi historial
 * formativo) también: la API devuelve solo el historial de la sesión. `/formacion/cuadernillo`
 * `/formacion/cuadernillo` (Mi cuadernillo), `/formacion/asesorias` (Mis asesorías) y
 * `/formacion/revisiones` (Mis revisiones) solo exigen `authGuard`: todo dirigente puede tener un
 * cuadernillo, ser Asesor Personal de Formación o ser Revisor sin tener un rol de acceso. La
 * navegación solo muestra las dos últimas, y la asistencia, a quien le conciernen.
 * `/formacion/vinculos` y `/formacion/seguimiento` (panel y detalle) exigen `BOOKLET_SUPERVISION_ROLES`.
 * `/formacion/confirmacion-niveles` exige `LEVEL_CONFIRMATION_ROLES` (`DISTRICT_TRAINING_MANAGER`).
 * `/formacion/dirigentes` (historial formativo de otros dirigentes) exige `TRAINING_HISTORY_READER_ROLES`.
 * `/calendario` y `/especialidades` son públicos.
 */
import { isDevMode } from '@angular/core';
import { Routes } from '@angular/router';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import {
  BOOKLET_SUPERVISION_ROLES,
  CURRICULUM_CONFIG_ROLES,
  LEVEL_CONFIRMATION_ROLES,
  TRAINING_CATALOG_ROLES,
  TRAINING_HISTORY_READER_ROLES,
} from '@core/models/auth-roles';

export const routes: Routes = [
  {
    path: 'login',
    redirectTo: 'auth/login',
    pathMatch: 'full',
  },
  {
    path: 'auth',
    loadChildren: () => import('@features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: '',
    loadComponent: () =>
      import('@layout/main-layout/main-layout').then((m) => m.MainLayout),
    children: [
      {
        path: '',
        loadChildren: () =>
          import('@features/landing/landing.routes').then((m) => m.LANDING_ROUTES),
      },
      {
        path: 'calendario',
        loadChildren: () =>
          import('@features/training-calendar/training-calendar.routes').then(
            (m) => m.TRAINING_CALENDAR_ROUTES,
          ),
      },
      {
        path: 'especialidades',
        loadChildren: () =>
          import('@features/specialties/specialties.routes').then((m) => m.SPECIALTIES_ROUTES),
      },
      {
        path: 'secretaria/dirigentes',
        canActivate: [roleGuard('DISTRICT_SECRETARY')],
        loadComponent: () =>
          import('@features/secretariat/leader-registration-page').then((m) => m.LeaderRegistrationPage),
      },
      {
        path: 'secretaria/inscripciones',
        canActivate: [roleGuard('DISTRICT_SECRETARY')],
        loadComponent: () =>
          import('@features/secretariat/secretariat-enrollment-panel').then(
            (m) => m.SecretariatEnrollmentPanel,
          ),
      },
      {
        path: 'admin/modulos',
        canActivate: [authGuard, roleGuard(...TRAINING_CATALOG_ROLES)],
        loadChildren: () =>
          import('@features/training-catalog/training-catalog.routes').then(
            (m) => m.TRAINING_CATALOG_ROUTES,
          ),
      },
      {
        path: 'admin/programaciones',
        canActivate: [authGuard, roleGuard(...TRAINING_CATALOG_ROLES)],
        loadChildren: () =>
          import('@features/training-catalog/training-catalog.routes').then(
            (m) => m.SCHEDULED_MODULES_ROUTES,
          ),
      },
      {
        path: 'admin/lugares',
        canActivate: [authGuard, roleGuard(...TRAINING_CATALOG_ROLES)],
        loadChildren: () =>
          import('@features/training-catalog/training-catalog.routes').then(
            (m) => m.FACILITIES_ROUTES,
          ),
      },
      {
        path: 'admin/requisitos-formacion',
        canActivate: [authGuard, roleGuard(...CURRICULUM_CONFIG_ROLES)],
        loadChildren: () =>
          import('@features/curriculum-config/curriculum-config.routes').then(
            (m) => m.CURRICULUM_CONFIG_ROUTES,
          ),
      },
      {
        path: 'perfil/historial',
        canActivate: [authGuard],
        loadChildren: () =>
          import('@features/branch-history/branch-history.routes').then(
            (m) => m.BRANCH_HISTORY_ROUTES,
          ),
      },
      {
        path: 'formacion/asistencia',
        canActivate: [authGuard],
        loadChildren: () =>
          import('@features/attendance-list/attendance-list.routes').then(
            (m) => m.ATTENDANCE_LIST_ROUTES,
          ),
      },
      {
        path: 'formacion/historial',
        canActivate: [authGuard],
        loadChildren: () =>
          import('@features/training-history/training-history.routes').then(
            (m) => m.TRAINING_HISTORY_ROUTES,
          ),
      },
      {
        path: 'formacion/cuadernillo',
        canActivate: [authGuard],
        loadChildren: () =>
          import('@features/booklet/booklet.routes').then((m) => m.BOOKLET_ROUTES),
      },
      {
        path: 'formacion/asesorias',
        canActivate: [authGuard],
        loadChildren: () =>
          import('@features/booklet/booklet.routes').then((m) => m.ADVISORIES_ROUTES),
      },
      {
        path: 'formacion/revisiones',
        canActivate: [authGuard],
        loadChildren: () =>
          import('@features/booklet/booklet.routes').then((m) => m.REVIEWS_ROUTES),
      },
      {
        path: 'formacion/seguimiento',
        canActivate: [authGuard, roleGuard(...BOOKLET_SUPERVISION_ROLES)],
        loadChildren: () =>
          import('@features/booklet/booklet.routes').then((m) => m.BOOKLET_TRACKING_ROUTES),
      },
      {
        path: 'formacion/vinculos',
        canActivate: [authGuard, roleGuard(...BOOKLET_SUPERVISION_ROLES)],
        loadChildren: () =>
          import('@features/booklet/booklet.routes').then((m) => m.ADVISORY_HISTORY_ROUTES),
      },
      {
        path: 'formacion/confirmacion-niveles',
        canActivate: [authGuard, roleGuard(...LEVEL_CONFIRMATION_ROLES)],
        loadChildren: () =>
          import('@features/booklet/booklet.routes').then((m) => m.LEVEL_CONFIRMATIONS_ROUTES),
      },
      {
        path: 'formacion/dirigentes',
        canActivate: [authGuard, roleGuard(...TRAINING_HISTORY_READER_ROLES)],
        loadChildren: () =>
          import('@features/training-history/training-history.routes').then(
            (m) => m.LEADER_TRAINING_HISTORY_ROUTES,
          ),
      },
      {
        // La lista exige rol de supervisión en sus propias rutas; la invitación, solo sesión.
        path: 'formacion/comision-revisora',
        canActivate: [authGuard],
        loadChildren: () =>
          import('@features/review-commission/review-commission.routes').then(
            (m) => m.REVIEW_COMMISSION_ROUTES,
          ),
      },
    ],
  },

  // Rutas exclusivas del entorno de desarrollo
  ...(isDevMode()
    ? [
        {
          path: 'design-system',
          loadChildren: () =>
            import('@features/design-system/design-system.routes').then(
              (m) => m.DESIGN_SYSTEM_ROUTES,
            ),
        },
      ]
    : []),

  {
    path: '**',
    redirectTo: '',
  },
];
