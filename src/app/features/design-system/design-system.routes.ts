import { Routes } from '@angular/router';

/**
 * Rutas internas del catálogo de módulos de componentes DSC.
 *
 * Se cargan de manera diferida y únicamente
 * están disponibles cuando la aplicación
 * registra la ruta del Design System.
 */
export const DESIGN_SYSTEM_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import(
        './pages/design-system-layout/design-system-layout'
      ).then(m => m.DesignSystemLayout),

    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'colors',
      },
      {
        path: 'colors',
        title: 'Colores & Tokens | DSC Design System',
        loadComponent: () =>
          import(
            './pages/colors-page/colors-page'
          ).then(m => m.ColorsPage),
      },
      {
        path: 'formularios',
        title: 'Formularios & Entradas | DSC Design System',
        loadComponent: () =>
          import(
            './pages/forms-and-inputs/forms-and-inputs.component'
          ).then(m => m.FormsAndInputsComponent),
      },
      {
        path: 'buttons',
        title: 'Botones | DSC Design System',
        loadComponent: () =>
          import(
            './pages/buttons/buttons.component'
          ).then(m => m.ButtonsComponent),
      },
      {
        path: 'ui-elements',
        loadComponent: () =>
          import('./pages/ui-elements/ui-elements.component')
            .then(m => m.UIElementsComponent)
      },
      {
        path: 'indicators',
        loadComponent: () =>
          import('./pages/indicators/indicators.component')
            .then(m => m.IndicatorsComponent)
      },
      {
        path: 'estados-de-vista',
        title: 'Estados de vista | DSC Design System',
        loadComponent: () =>
          import('./pages/view-states/view-states.component')
            .then(m => m.ViewStatesComponent)
      },
      {
        path: 'notificaciones',
        title: 'Notificaciones | DSC Design System',
        loadComponent: () =>
          import('./pages/notifications/notifications.component')
            .then(m => m.NotificationsComponent)
      },
      {
        path: 'superposiciones',
        title: 'Superposiciones | DSC Design System',
        loadComponent: () =>
          import('./pages/overlays/overlays.component')
            .then(m => m.OverlaysComponent)
      },
    ],
  },
];
