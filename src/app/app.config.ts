/**
 * Configuración de providers de aplicación (router, HTTP, errores globales).
 * Los singletons de `core/` se registran aquí o con `providedIn: 'root'`.
 */
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';

import { authInterceptor } from '@core/interceptors/auth.interceptor';
import { httpRetryInterceptor } from '@core/interceptors/http-retry.interceptor';
import { PageTitleStrategy } from '@core/services/page-title.strategy';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // Página nueva: arriba; al volver: donde estaba. Los filtros en la URL usan `scroll: 'manual'`.
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    { provide: TitleStrategy, useExisting: PageTitleStrategy },
    // `fetch` no informa el avance de una subida; los envíos de archivos lo necesitan (ADR 0009).
    provideHttpClient(withXhr(), withInterceptors([authInterceptor, httpRetryInterceptor])),
  ],
};
