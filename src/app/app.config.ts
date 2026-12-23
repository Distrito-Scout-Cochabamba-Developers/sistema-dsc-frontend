/**
 * Configuración de providers de aplicación (router, HTTP, errores globales).
 * Los singletons de `core/` se registran aquí o con `providedIn: 'root'`.
 */
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { authInterceptor } from '@core/interceptors/auth.interceptor';
import { httpRetryInterceptor } from '@core/interceptors/http-retry.interceptor';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // `fetch` no informa el avance de una subida; los envíos de archivos lo necesitan (ADR 0009).
    provideHttpClient(withXhr(), withInterceptors([authInterceptor, httpRetryInterceptor])),
  ],
};
