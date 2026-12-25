import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { AUTH_TOKEN_STORAGE_KEY } from '@core/utils/auth-token.storage';

import { MainLayout } from './main-layout';
import { NAV_CHOICES_STORAGE_KEY } from './nav-choices.storage';

/** Página vacía para las rutas de prueba. */
@Component({ template: '' })
class BlankPage {}

/** Página con datos privados. */
@Component({ template: '<p data-testid="private-page">Ana Rojas</p>' })
class PrivatePage {}

describe('MainLayout', () => {
  let fixture: ComponentFixture<MainLayout>;
  let root: HTMLElement;

  function signIn(roles: string[]): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'ana.laura',
      email: 'ana.laura@example.test',
      roles,
      displayName: 'ana.laura',
    });
  }

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(MainLayout);
    root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  function menuButton(): HTMLButtonElement {
    return root.querySelector<HTMLButtonElement>('[data-testid="mobile-menu-button"] button')!;
  }

  function menuPanel(): HTMLElement {
    return root.querySelector<HTMLElement>('[data-testid="mobile-menu"]')!;
  }

  function linkHrefs(testId: string): (string | null)[] {
    return Array.from(root.querySelectorAll(`[data-testid="${testId}"]`)).map((el) => el.getAttribute('href'));
  }

  async function openMenu(): Promise<void> {
    menuButton().click();
    await fixture.whenStable();
  }

  beforeEach(() => {
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(NAV_CHOICES_STORAGE_KEY);
    TestBed.configureTestingModule({
      imports: [MainLayout],
      providers: [
        provideRouter([{ path: '**', component: BlankPage }]),
        // La campana consulta su contador al iniciar sesión; `whenStable` espera la respuesta.
        provideHttpClient(withInterceptors([() => of(new HttpResponse({ body: { unreadCount: 0 } }))])),
      ],
    });
  });

  afterEach(() => {
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(NAV_CHOICES_STORAGE_KEY);
  });

  it('no muestra el botón Menú sin sesión', async () => {
    await render();

    expect(root.querySelector('[data-testid="mobile-menu-button"]')).toBeNull();
    expect(menuPanel()).toBeNull();
  });

  it('el botón Menú alterna aria-expanded y la visibilidad del panel', async () => {
    signIn(['BRANCH_COMMISSIONER']);
    await render();

    const button = menuButton();
    expect(button.textContent).toContain('Menú');
    expect(button.getAttribute('aria-controls')).toBe(menuPanel().id);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(menuPanel().hidden).toBe(true);

    await openMenu();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(menuPanel().hidden).toBe(false);

    await openMenu();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(menuPanel().hidden).toBe(true);
  });

  it('Escape cierra el menú y devuelve el foco al botón', async () => {
    signIn(['BRANCH_COMMISSIONER']);
    await render();
    await openMenu();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menuButton());
  });

  it('se cierra al navegar', async () => {
    signIn(['BRANCH_COMMISSIONER']);
    await render();
    await openMenu();

    await TestBed.inject(Router).navigateByUrl('/calendario');
    await fixture.whenStable();

    expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    expect(menuPanel().hidden).toBe(true);
  });

  it('se cierra al pulsar un enlace del menú', async () => {
    signIn(['ADMIN']);
    await render();
    await openMenu();

    root.querySelector<HTMLAnchorElement>('[data-testid="mobile-menu-link"]')!.click();
    await fixture.whenStable();

    expect(menuButton().getAttribute('aria-expanded')).toBe('false');
  });

  it('en el menú móvil, los enlaces principales van antes que los de funcionalidades', async () => {
    signIn(['ADMIN']);
    await render();

    expect(linkHrefs('mobile-menu-primary-link')).toEqual(['/calendario', '/especialidades', '/']);
    const panelHrefs = Array.from(menuPanel().querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(panelHrefs.indexOf('/calendario')).toBeLessThan(panelHrefs.indexOf('/admin/modulos'));
  });

  it.each([false, true])('el encabezado enlaza a Especialidades (con sesión: %s)', async (session) => {
    if (session) signIn([]);
    await render();

    const link = root.querySelector('header > div nav a[href="/especialidades"]')!;
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/especialidades');
    expect(link.getAttribute('aria-current')).toBe('page');
  });

  it('con sesión, la navegación principal del encabezado se oculta en móvil para no partirlo en dos líneas', async () => {
    signIn(['BRANCH_COMMISSIONER']);
    await render();

    const headerNav = root.querySelector('header > div nav[aria-label="Principal"]')!;
    expect(headerNav.classList).toContain('hidden');
    expect(headerNav.classList).toContain('md:flex');
  });

  it('sin roles de gestión muestra Listas de asistencia y Mi historial de rama, en menú y sidebar', async () => {
    signIn(['BRANCH_COMMISSIONER']);
    await render();

    expect(linkHrefs('mobile-menu-link')).toEqual([
      '/formacion/cuadernillo',
      '/formacion/historial',
      '/perfil/historial',
      '/formacion/asesorias',
      '/formacion/revisiones',
      '/formacion/asistencia',
    ]);
    expect(linkHrefs('sidebar-link')).toEqual([
      '/formacion/cuadernillo',
      '/formacion/historial',
      '/perfil/historial',
      '/formacion/asesorias',
      '/formacion/revisiones',
      '/formacion/asistencia',
    ]);
    expect(root.querySelector('aside')).not.toBeNull();
  });

  it('toda sesión, también sin roles de acceso, enlaza a Mis revisiones en /formacion/revisiones', async () => {
    signIn([]);
    await render();

    expect(linkHrefs('sidebar-link')).toContain('/formacion/revisiones');
    expect(linkHrefs('mobile-menu-link')).toContain('/formacion/revisiones');
  });

  it('Mi historial de rama apunta a /perfil/historial', async () => {
    signIn([]);
    await render();

    expect(linkHrefs('sidebar-link')).toContain('/perfil/historial');
  });

  it('toda sesión enlaza a su historial formativo en /formacion/historial', async () => {
    signIn([]);
    await render();

    const hrefs = (testId: string): (string | null)[] =>
      Array.from(root.querySelectorAll<HTMLAnchorElement>(`[data-testid="${testId}"]`)).map((link) =>
        link.getAttribute('href'),
      );
    expect(hrefs('sidebar-link')).toContain('/formacion/historial');
    expect(hrefs('mobile-menu-link')).toContain('/formacion/historial');
  });

  it('toda sesión, también la del Disertante sin rol, enlaza a las listas de asistencia', async () => {
    signIn([]);
    await render();

    const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-testid="sidebar-link"]'));
    expect(links.map((link) => link.getAttribute('href'))).toContain('/formacion/asistencia');
  });

  it('la secretaría ve los enlaces de gestión, iguales en menú y sidebar', async () => {
    signIn(['DISTRICT_SECRETARY']);
    await render();

    const expected = [
      '/formacion/cuadernillo',
      '/formacion/historial',
      '/perfil/historial',
      '/formacion/asesorias',
      '/formacion/revisiones',
      '/formacion/asistencia',
      '/secretaria/inscripciones',
      '/admin/modulos',
      '/admin/programaciones',
      '/admin/lugares',
      '/admin/requisitos-formacion',
      '/formacion/dirigentes',
    ];
    expect(linkHrefs('mobile-menu-link')).toEqual(expected);
    expect(linkHrefs('sidebar-link')).toEqual(expected);
  });

  it('el administrador ve el catálogo pero no inscripciones ni requisitos', async () => {
    signIn(['ADMIN']);
    await render();

    expect(linkHrefs('mobile-menu-link')).toEqual([
      '/formacion/cuadernillo',
      '/formacion/historial',
      '/perfil/historial',
      '/formacion/asesorias',
      '/formacion/revisiones',
      '/formacion/asistencia',
      '/admin/modulos',
      '/admin/programaciones',
      '/admin/lugares',
    ]);
  });

  it('el CAE (ADULT_RESOURCES_COORDINATOR) ve Módulos, Requisitos, Seguimiento y Vínculos de asesoría', async () => {
    signIn(['ADULT_RESOURCES_COORDINATOR']);
    await render();

    expect(linkHrefs('mobile-menu-link')).toEqual([
      '/formacion/cuadernillo',
      '/formacion/historial',
      '/perfil/historial',
      '/formacion/asesorias',
      '/formacion/revisiones',
      '/formacion/asistencia',
      '/admin/modulos',
      '/admin/programaciones',
      '/admin/lugares',
      '/admin/requisitos-formacion',
      '/formacion/seguimiento',
      '/formacion/vinculos',
      '/formacion/comision-revisora',
      '/formacion/dirigentes',
    ]);
    expect(linkHrefs('sidebar-link')).toEqual([
      '/formacion/cuadernillo',
      '/formacion/historial',
      '/perfil/historial',
      '/formacion/asesorias',
      '/formacion/revisiones',
      '/formacion/asistencia',
      '/admin/modulos',
      '/admin/programaciones',
      '/admin/lugares',
      '/admin/requisitos-formacion',
      '/formacion/seguimiento',
      '/formacion/vinculos',
      '/formacion/comision-revisora',
      '/formacion/dirigentes',
    ]);
  });

  it('el Responsable de Formación Distrital enlaza a historiales formativos, seguimiento, vínculos y confirmación de niveles', async () => {
    signIn(['DISTRICT_TRAINING_MANAGER']);
    await render();

    const sidebarHrefs = linkHrefs('sidebar-link');
    const mobileHrefs = linkHrefs('mobile-menu-link');
    expect(sidebarHrefs).toContain('/formacion/dirigentes');
    expect(sidebarHrefs).toContain('/formacion/seguimiento');
    expect(sidebarHrefs).toContain('/formacion/vinculos');
    expect(sidebarHrefs).toContain('/formacion/confirmacion-niveles');
    expect(mobileHrefs).toContain('/formacion/confirmacion-niveles');
  });

  it.each([
    ['ADULT_RESOURCES_COORDINATOR'],
    ['DISTRICT_SECRETARY'],
    ['ADMIN'],
    ['BRANCH_COMMISSIONER'],
  ])('el rol %s no enlaza a confirmación de niveles', async (role) => {
    signIn([role]);
    await render();

    expect(linkHrefs('sidebar-link')).not.toContain('/formacion/confirmacion-niveles');
    expect(linkHrefs('mobile-menu-link')).not.toContain('/formacion/confirmacion-niveles');
  });

  it('sin rol de supervisión no enlaza a seguimiento ni a vínculos de asesoría', async () => {
    signIn(['DISTRICT_SECRETARY', 'ADMIN', 'BRANCH_COMMISSIONER']);
    await render();

    expect(linkHrefs('sidebar-link')).not.toContain('/formacion/seguimiento');
    expect(linkHrefs('mobile-menu-link')).not.toContain('/formacion/seguimiento');
    expect(linkHrefs('sidebar-link')).not.toContain('/formacion/vinculos');
    expect(linkHrefs('mobile-menu-link')).not.toContain('/formacion/vinculos');
  });

  it('sin rol lector no enlaza a historiales formativos de otros dirigentes', async () => {
    signIn(['BRANCH_COMMISSIONER', 'ADMIN']);
    await render();

    const hrefs = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-testid="mobile-menu-link"]')).map(
      (link) => link.getAttribute('href'),
    );
    expect(hrefs).not.toContain('/formacion/dirigentes');
  });

  it.each([
    ['DISTRICT_TRAINING_MANAGER', true],
    ['ADULT_RESOURCES_COORDINATOR', true],
    ['ADMIN', false],
    ['DISTRICT_SECRETARY', false],
  ])('con rol %s el enlace a la Comisión Revisora se muestra: %s', async (role, visible) => {
    signIn([role]);
    await render();

    expect(linkHrefs('sidebar-link').includes('/formacion/comision-revisora')).toBe(visible);
  });

  it('muestra la campana de notificaciones solo con sesión', async () => {
    await render();
    const bell = () => root.querySelector('[data-testid="notification-bell-trigger"]');
    expect(bell()).toBeNull();

    signIn([]);
    await fixture.whenStable();

    expect(bell()).not.toBeNull();
  });

  it('marca el enlace activo por color y con aria-current', async () => {
    signIn(['ADMIN']);
    await TestBed.inject(Router).navigateByUrl('/admin/modulos');
    await render();

    const link = root.querySelector<HTMLAnchorElement>(
      '[data-testid="mobile-menu-link"][href="/admin/modulos"]',
    )!;
    expect(link.classList).toContain('text-dsc-dark');
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(link.textContent).not.toContain('Seleccionado');
  });

  it('no marca Mi cuadernillo cuando se abren los envíos de un cuadernillo', async () => {
    signIn([]);
    await TestBed.inject(Router).navigateByUrl('/formacion/cuadernillo/5/envios');
    await render();

    const bookletLinks = Array.from(
      root.querySelectorAll<HTMLAnchorElement>('a[href="/formacion/cuadernillo"]'),
    );
    expect(bookletLinks.length).toBeGreaterThan(0);
    for (const link of bookletLinks) {
      expect(link.getAttribute('aria-current')).toBeNull();
      expect(link.classList).not.toContain('text-dsc-dark');
    }
  });

  it('marca Mi cuadernillo solo en /formacion/cuadernillo y Mis revisiones también en sus subrutas', async () => {
    signIn([]);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/formacion/cuadernillo');
    await render();

    const bookletLink = root.querySelector<HTMLAnchorElement>(
      '[data-testid="sidebar-link"][href="/formacion/cuadernillo"]',
    )!;
    expect(bookletLink.getAttribute('aria-current')).toBe('page');

    await router.navigateByUrl('/formacion/revisiones/300');
    await fixture.whenStable();

    const reviewsLink = root.querySelector<HTMLAnchorElement>(
      '[data-testid="sidebar-link"][href="/formacion/revisiones"]',
    )!;
    expect(reviewsLink.getAttribute('aria-current')).toBe('page');
    expect(bookletLink.getAttribute('aria-current')).toBeNull();
  });

  describe('bloques de funcionalidades', () => {
    const group = (id: string): HTMLButtonElement =>
      root.querySelector<HTMLButtonElement>(`[data-nav-group="${id}"] [data-testid="sidebar-group"]`)!;
    const isOpen = (id: string): boolean => {
      const button = group(id);
      const list = root.querySelector<HTMLElement>(`#${button.getAttribute('aria-controls')}`)!;
      expect(button.getAttribute('aria-expanded')).toBe(String(!list.hidden));
      return !list.hidden;
    };
    const toggle = async (id: string): Promise<void> => {
      group(id).click();
      await fixture.whenStable();
    };

    it('abre los personales y deja plegados los de gestión', async () => {
      signIn(['ADULT_RESOURCES_COORDINATOR']);
      await render();

      expect(['training', 'tasks', 'modules', 'supervision'].map(isOpen)).toEqual([
        true,
        true,
        false,
        false,
      ]);
    });

    it('no muestra bloques sin enlaces', async () => {
      signIn([]);
      await render();

      expect(group('training')).not.toBeNull();
      expect(group('modules')).toBeNull();
      expect(group('supervision')).toBeNull();
    });

    it('abre el bloque de la página actual, también en sus subrutas, y permite cerrarlo', async () => {
      signIn(['ADULT_RESOURCES_COORDINATOR']);
      await TestBed.inject(Router).navigateByUrl('/formacion/seguimiento/12?origen=inicio');
      await render();
      expect(isOpen('supervision')).toBe(true);
      expect(isOpen('modules')).toBe(false);

      await TestBed.inject(Router).navigateByUrl('/admin/modulos');
      await fixture.whenStable();
      expect(isOpen('modules')).toBe(true);

      await toggle('modules');
      expect(isOpen('modules')).toBe(false);
    });

    it('recuerda los bloques que la persona abrió o cerró', async () => {
      signIn(['ADULT_RESOURCES_COORDINATOR']);
      await render();
      await toggle('supervision');
      await toggle('training');

      fixture.destroy();
      await render();

      expect(isOpen('supervision')).toBe(true);
      expect(isOpen('training')).toBe(false);
    });

    it('ignora elecciones guardadas ilegibles', async () => {
      localStorage.setItem(NAV_CHOICES_STORAGE_KEY, '{mal');
      signIn([]);
      await render();

      expect(isOpen('training')).toBe(true);
    });
  });

  describe('cerrar sesión', () => {
    let canLeave: boolean;

    async function openPrivatePage(): Promise<void> {
      canLeave = true;
      const router = TestBed.inject(Router);
      router.resetConfig([
        { path: 'privada', component: PrivatePage, canDeactivate: [() => canLeave] },
        { path: '**', component: BlankPage },
      ]);
      signIn([]);
      await router.navigateByUrl('/privada');
      await render();
    }

    async function logout(): Promise<void> {
      root.querySelector<HTMLButtonElement>('[data-testid="logout"]')!.click();
      await fixture.whenStable();
    }

    const privatePage = () => root.querySelector('[data-testid="private-page"]');
    const signedIn = () => TestBed.inject(AuthSessionService).isAuthenticated();

    it('desmonta la página privada, cierra los avisos y va al inicio', async () => {
      await openPrivatePage();
      expect(privatePage()).not.toBeNull();
      TestBed.inject(NotificationToastService).success('Avisamos a Ana Rojas', { durationMs: null });

      await logout();

      expect(signedIn()).toBe(false);
      expect(privatePage()).toBeNull();
      expect(TestBed.inject(Router).url).toBe('/');
      expect(root.querySelector('[data-testid="toast"]')).toBeNull();
    });

    it('si se decide no salir de la página, la sesión sigue', async () => {
      await openPrivatePage();
      canLeave = false;

      await logout();
      expect(privatePage()).not.toBeNull();
      expect(signedIn()).toBe(true);

      canLeave = true;
      await logout();
      expect(signedIn()).toBe(false);
    });

    it('si el inicio no se puede cargar, igual cierra la sesión', async () => {
      await openPrivatePage();
      TestBed.inject(Router).resetConfig([
        { path: '', pathMatch: 'full', loadComponent: () => Promise.reject(new Error('sin red')) },
      ]);

      await logout();
      await vi.waitFor(() => expect(signedIn()).toBe(false));
    });

    it('en el inicio también cierra la sesión', async () => {
      signIn([]);
      await TestBed.inject(Router).navigateByUrl('/');
      await render();

      await logout();

      expect(signedIn()).toBe(false);
    });
  });

  it('muestra los toasts publicados en el servicio y los cierra a mano', async () => {
    await render();
    const toasts = TestBed.inject(NotificationToastService);

    toasts.success('Lista guardada', { durationMs: null });
    toasts.error('No se pudo guardar', { durationMs: null });
    await fixture.whenStable();

    const region = root.querySelector<HTMLElement>('[data-testid="toast-region"]')!;
    const shown = Array.from(region.querySelectorAll<HTMLElement>('[data-testid="toast"]'));
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(shown.map((toast) => toast.getAttribute('data-kind'))).toEqual(['success', 'error']);

    shown[0]!.querySelector<HTMLButtonElement>('[data-testid="toast-close"] button')!.click();
    await fixture.whenStable();

    expect(toasts.toasts().map((toast) => toast.message)).toEqual(['No se pudo guardar']);
    expect(region.querySelectorAll('[data-testid="toast"]')).toHaveLength(1);
  });

  it('«Saltar al contenido» lleva el foco al contenido sin salir de la página', async () => {
    await render();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });

    root.querySelector('a[href="#contenido-principal"]')!.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(root.querySelector('main'));
  });
});
