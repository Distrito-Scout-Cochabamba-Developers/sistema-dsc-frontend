/**
 * Rutas diferidas de las listas de asistencia por sesión.
 */
import { Routes } from '@angular/router';

export const ATTENDANCE_LIST_ROUTES: Routes = [
  {
    path: '',
    title: 'Lista de asistencia a módulos | DSC',
    loadComponent: () => import('./attendance-sessions-page').then((m) => m.AttendanceSessionsPage),
  },
  {
    path: ':scheduleId',
    title: 'Lista de asistencia | DSC',
    loadComponent: () => import('./attendance-list-page').then((m) => m.AttendanceListPage),
  },
];
