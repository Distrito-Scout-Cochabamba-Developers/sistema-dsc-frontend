import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type CanActivateFn, Router, provideRouter } from '@angular/router';
import { firstValueFrom, isObservable } from 'rxjs';

import { authInterceptor } from '@core/interceptors/auth.interceptor';
import { AuthSessionService } from '@core/services/auth-session.service';
import { AUTH_TOKEN_STORAGE_KEY, writeStoredAuth } from '@core/utils/auth-token.storage';
import { MainLayout } from '@layout/main-layout/main-layout';

import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('no llama /me si no hay JWT guardado', () => {
    TestBed.createComponent(App);
    TestBed.inject(HttpTestingController).expectNone('/api/v1/auth/me');
  });

  it('el enlace antiguo de autorregistro de asistencia lleva al inicio', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    const router = TestBed.inject(Router);

    for (const path of ['/asistencia/88', '/asistencia']) {
      await router.navigateByUrl('/calendario');
      expect(router.url).toBe('/calendario');
      await router.navigateByUrl(path);
      expect(router.url).toBe('/');
    }
  });

  it('expone requisitos de formación con carga diferida y guards', async () => {
    const children = routes.find((route) => route.path === '')?.children ?? [];
    const route = children.find((route) => route.path === 'admin/requisitos-formacion');
    expect(route?.canActivate).toHaveLength(2);
    expect(route?.loadChildren).toBeTypeOf('function');
    const { CURRICULUM_CONFIG_ROUTES } =
      await import('./features/curriculum-config/curriculum-config.routes');
    expect(CURRICULUM_CONFIG_ROUTES[0]?.title).toBe('Requisitos de formación | DSC');
  });

  it('expone Mi historial de rama en /perfil/historial con carga diferida y solo authGuard', async () => {
    const children = routes.find((route) => route.path === '')?.children ?? [];
    const route = children.find((route) => route.path === 'perfil/historial');
    expect(route?.canActivate).toHaveLength(1);
    expect(route?.loadChildren).toBeTypeOf('function');
    const { BRANCH_HISTORY_ROUTES } =
      await import('./features/branch-history/branch-history.routes');
    expect(BRANCH_HISTORY_ROUTES[0]?.title).toBe('Mi historial de rama | DSC');
  });

  it('expone Mi cuadernillo en /formacion/cuadernillo con carga diferida y solo authGuard', async () => {
    const children = routes.find((route) => route.path === '')?.children ?? [];
    const route = children.find((route) => route.path === 'formacion/cuadernillo');
    expect(route?.canActivate).toHaveLength(1);
    expect(route?.loadChildren).toBeTypeOf('function');
    const { BOOKLET_ROUTES } = await import('./features/booklet/booklet.routes');
    expect(BOOKLET_ROUTES[0]?.title).toBe('Mi cuadernillo | DSC');
  });

  it('expone Mis asesorías en /formacion/asesorias con carga diferida y solo authGuard', async () => {
    const children = routes.find((route) => route.path === '')?.children ?? [];
    const route = children.find((route) => route.path === 'formacion/asesorias');
    expect(route?.canActivate).toHaveLength(1);
    expect(route?.loadChildren).toBeTypeOf('function');
    const { ADVISORIES_ROUTES } = await import('./features/booklet/booklet.routes');
    expect(ADVISORIES_ROUTES[0]?.title).toBe('Mis asesorías | DSC');
  });

  it('expone Vínculos de asesoría en /formacion/vinculos con carga diferida y guards de supervisión', async () => {
    const children = routes.find((route) => route.path === '')?.children ?? [];
    const route = children.find((route) => route.path === 'formacion/vinculos');
    expect(route?.canActivate).toHaveLength(2);
    expect(route?.loadChildren).toBeTypeOf('function');
    const { ADVISORY_HISTORY_ROUTES } = await import('./features/booklet/booklet.routes');
    expect(ADVISORY_HISTORY_ROUTES[0]?.title).toBe('Vínculos de asesoría | DSC');

    const roleCheck = route!.canActivate![1] as CanActivateFn;
    const auth = TestBed.inject(AuthSessionService);
    const router = TestBed.inject(Router);

    for (const allowedRole of ['DISTRICT_TRAINING_MANAGER', 'ADULT_RESOURCES_COORDINATOR']) {
      auth.applyAuthenticatedProfile({
        id: 1,
        personId: 1,
        username: 'supervisor',
        displayName: 'Supervisor',
        email: 'sup@example.com',
        roles: [allowedRole],
      });
      const result = TestBed.runInInjectionContext(() =>
        roleCheck({} as never, { url: '/formacion/vinculos' } as never),
      );
      expect(isObservable(result) ? await firstValueFrom(result) : result).toBe(true);
    }

    for (const deniedRole of ['DISTRICT_SECRETARY', 'ADMIN', 'BRANCH_COMMISSIONER']) {
      auth.applyAuthenticatedProfile({
        id: 2,
        personId: 2,
        username: 'otro',
        displayName: 'Otro',
        email: 'otro@example.com',
        roles: [deniedRole],
      });
      const result = TestBed.runInInjectionContext(() =>
        roleCheck({} as never, { url: '/formacion/vinculos' } as never),
      );
      expect(isObservable(result) ? await firstValueFrom(result) : result).toEqual(
        router.createUrlTree(['/']),
      );
    }
  });

  it('muestra la nueva ruta en el menú solo para los roles autorizados', () => {
    const fixture = TestBed.createComponent(MainLayout);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('a[href="/admin/requisitos-formacion"]')).toBeNull();
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'secretaria',
      displayName: 'Secretaría',
      email: 'secretaria@example.com',
      roles: ['DISTRICT_SECRETARY'],
    });
    fixture.detectChanges();
    expect(root.querySelector('a[href="/admin/requisitos-formacion"]')?.textContent?.trim()).toBe(
      'Requisitos de formación',
    );
    TestBed.inject(HttpTestingController).expectOne('/api/v1/me/capabilities');
  });

  it('hidrata la sesión desde /api/v1/auth/me cuando hay token', () => {
    writeStoredAuth({
      token: 'stored-jwt',
      expiresAt: '2099-01-01T00:00:00.000Z',
      persist: false,
    });
    TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    const req = http.expectOne('/api/v1/auth/me');
    expect(req.request.headers.get('Authorization')).toBe('Bearer stored-jwt');
    req.flush({
      id: 7,
      personId: 7,
      username: 'dirigent',
      email: 'dirigent@dsc.org',
      fullName: 'Diego Gente',
      roles: ['BRANCH_COMMISSIONER'],
    });

    const auth = TestBed.inject(AuthSessionService);
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.currentUser()?.displayName).toBe('Diego Gente');
    expect(auth.roles()).toEqual(['BRANCH_COMMISSIONER']);
  });
});
