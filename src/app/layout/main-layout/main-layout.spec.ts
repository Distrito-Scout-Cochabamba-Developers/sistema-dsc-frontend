import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { Observable, Subject, map, of } from 'rxjs';

import { AUTH_ROLE_CODES } from '@core/models/auth-roles';
import type { MyCapabilities } from '@core/models/capabilities.models';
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

const NO_CAPABILITIES: MyCapabilities = {
  canAdvise: false,
  canReview: false,
  canTakeAttendance: false,
};

describe('MainLayout', () => {
  let capabilities: Observable<MyCapabilities>;
  let capabilityRequests: number;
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

  function grant(granted: Partial<MyCapabilities>): void {
    capabilities = of({ ...NO_CAPABILITIES, ...granted });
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
    grant({});
    capabilityRequests = 0;
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(NAV_CHOICES_STORAGE_KEY);
    TestBed.configureTestingModule({
      imports: [MainLayout],
      providers: [
        provideRouter([{ path: '**', component: BlankPage }]),
        // La campana consulta su contador al iniciar sesión; `whenStable` espera la respuesta.
        provideHttpClient(
          withInterceptors([
            ({ url }) => {
              if (url.endsWith('/me/capabilities')) {
                capabilityRequests++;
                return capabilities.pipe(map((body) => new HttpResponse({ body })));
              }
              return of(new HttpResponse({ body: { unreadCount: 0 } }));
            },
          ]),
        ),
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

  it('sin roles ni funciones no hay barra lateral ni bloques en el menú', async () => {
    signIn(['BRANCH_COMMISSIONER']);
    await render();

    expect(root.querySelector('aside')).toBeNull();
    expect(linkHrefs('mobile-menu-link')).toEqual([]);
    expect(linkHrefs('mobile-menu-primary-link')).not.toEqual([]);
  });

  it.each<[keyof MyCapabilities, string]>([
    ['canAdvise', '/formacion/asesorias'],
    ['canReview', '/formacion/revisiones'],
    ['canTakeAttendance', '/formacion/asistencia'],
  ])('con la función %s, sin rol, solo enlaza a %s', async (capability, href) => {
    grant({ [capability]: true });
    signIn([]);
    await render();

    expect(linkHrefs('sidebar-link')).toEqual([href]);
    expect(linkHrefs('mobile-menu-link')).toEqual([href]);
  });

  it('Secretaría enlaza a la asistencia por su rol, sin esperar sus funciones', async () => {
    capabilities = new Subject();
    signIn(['DISTRICT_SECRETARY']);
    fixture = TestBed.createComponent(MainLayout);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();

    expect(linkHrefs('sidebar-link')).toContain('/formacion/asistencia');
  });

  it('las páginas personales no se repiten en la barra lateral ni en el menú móvil', async () => {
    grant({ canAdvise: true, canReview: true, canTakeAttendance: true });
    signIn([...AUTH_ROLE_CODES]);
    await render();

    const hrefs = [...linkHrefs('sidebar-link'), ...linkHrefs('mobile-menu-link')];
    for (const personal of ['/formacion/cuadernillo', '/formacion/historial', '/perfil/historial']) {
      expect(hrefs).not.toContain(personal);
    }
  });

  it('bloques y enlaces van en orden alfabético', async () => {
    grant({ canAdvise: true, canReview: true, canTakeAttendance: true });
    signIn([...AUTH_ROLE_CODES]);
    await render();

    const expectSorted = (elements: Iterable<Element>): void => {
      const labels = Array.from(elements, (element) => element.textContent!.trim());
      expect(labels.length).toBeGreaterThan(1);
      expect(labels).toEqual([...labels].sort(new Intl.Collator('es').compare));
    };
    for (const nav of [root.querySelector('aside')!, menuPanel()]) {
      expectSorted(nav.querySelectorAll('[data-nav-group] > button'));
      for (const group of nav.querySelectorAll('[data-nav-group]')) {
        expectSorted(group.querySelectorAll('a'));
      }
    }
  });

  it('la secretaría ve los enlaces de gestión, iguales en menú y sidebar', async () => {
    signIn(['DISTRICT_SECRETARY']);
    await render();

    const expected = [
      '/secretaria/dirigentes',
      '/secretaria/inscripciones',
      '/formacion/asistencia',
      '/admin/lugares',
      '/admin/modulos',
      '/admin/programaciones',
      '/admin/requisitos-formacion',
      '/formacion/dirigentes',
    ];
    expect(linkHrefs('mobile-menu-link')).toEqual(expected);
    expect(linkHrefs('sidebar-link')).toEqual(expected);
  });

  it('el administrador ve el catálogo pero no inscripciones, asistencia ni requisitos', async () => {
    signIn(['ADMIN']);
    await render();

    expect(linkHrefs('mobile-menu-link')).toEqual([
      '/admin/lugares',
      '/admin/modulos',
      '/admin/programaciones',
    ]);
  });

  it('el CAE (ADULT_RESOURCES_COORDINATOR) ve asistencia, catálogo, requisitos y supervisión', async () => {
    signIn(['ADULT_RESOURCES_COORDINATOR']);
    await render();

    const expected = [
      '/formacion/asistencia',
      '/admin/lugares',
      '/admin/modulos',
      '/admin/programaciones',
      '/admin/requisitos-formacion',
      '/formacion/comision-revisora',
      '/formacion/dirigentes',
      '/formacion/seguimiento',
      '/formacion/vinculos',
    ];
    expect(linkHrefs('mobile-menu-link')).toEqual(expected);
    expect(linkHrefs('sidebar-link')).toEqual(expected);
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

  it('marca Mis revisiones también en sus subrutas', async () => {
    grant({ canReview: true });
    signIn([]);
    await TestBed.inject(Router).navigateByUrl('/formacion/revisiones/300');
    await render();

    const link = root.querySelector('[data-testid="sidebar-link"][href="/formacion/revisiones"]')!;
    expect(link.getAttribute('aria-current')).toBe('page');
  });

  describe('paneles del encabezado', () => {
    const profileTrigger = () =>
      root.querySelector<HTMLButtonElement>('[data-testid="profile-menu-trigger"]');
    const bellTrigger = () =>
      root.querySelector<HTMLButtonElement>('[data-testid="notification-bell-trigger"]')!;
    const openPanels = () =>
      ['profile-menu-panel', 'notification-bell-panel', 'mobile-menu'].filter((testId) => {
        const panel = root.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
        return panel && !panel.hidden;
      });

    it('el menú personal solo aparece con sesión', async () => {
      await render();
      expect(profileTrigger()).toBeNull();

      signIn([]);
      await fixture.whenStable();
      expect(profileTrigger()).not.toBeNull();
    });

    it('solo hay uno abierto a la vez', async () => {
      signIn([]);
      await render();

      const steps: [HTMLButtonElement, string][] = [
        [menuButton(), 'mobile-menu'],
        [profileTrigger()!, 'profile-menu-panel'],
        [bellTrigger(), 'notification-bell-panel'],
        [profileTrigger()!, 'profile-menu-panel'],
        [menuButton(), 'mobile-menu'],
        [bellTrigger(), 'notification-bell-panel'],
      ];
      for (const [button, panel] of steps) {
        button.click();
        await fixture.whenStable();
        expect(openPanels()).toEqual([panel]);
      }
    });

    it('al abrir la campana muestra los enlaces de una función recién asignada', async () => {
      signIn([]);
      await render();
      expect(capabilityRequests).toBe(1);
      grant({ canReview: true });

      bellTrigger().click();
      await fixture.whenStable();

      expect(linkHrefs('sidebar-link')).toEqual(['/formacion/revisiones']);
    });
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
      grant({ canAdvise: true });
      signIn(['ADULT_RESOURCES_COORDINATOR']);
      await render();

      expect(['booklets', 'modules', 'supervision'].map(isOpen)).toEqual([true, false, false]);
    });

    it('abre Módulos si la persona solo anota asistencia', async () => {
      grant({ canTakeAttendance: true });
      signIn([]);
      await render();

      expect(isOpen('modules')).toBe(true);
    });

    it('no muestra bloques sin enlaces', async () => {
      grant({ canReview: true });
      signIn([]);
      await render();

      expect(group('booklets')).not.toBeNull();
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

    it('abre el bloque de la página actual aunque sus enlaces lleguen después', async () => {
      localStorage.setItem(NAV_CHOICES_STORAGE_KEY, JSON.stringify({ booklets: false }));
      const response = new Subject<MyCapabilities>();
      capabilities = response;
      signIn([]);
      await TestBed.inject(Router).navigateByUrl('/formacion/revisiones/300');
      fixture = TestBed.createComponent(MainLayout);
      root = fixture.nativeElement as HTMLElement;
      fixture.detectChanges();
      expect(group('booklets')).toBeNull();

      response.next({ ...NO_CAPABILITIES, canReview: true });
      response.complete();
      await fixture.whenStable();

      expect(isOpen('booklets')).toBe(true);
    });

    it('recuerda los bloques que la persona abrió o cerró', async () => {
      grant({ canAdvise: true });
      signIn(['ADULT_RESOURCES_COORDINATOR']);
      await render();
      await toggle('supervision');
      await toggle('booklets');

      fixture.destroy();
      await render();

      expect(isOpen('supervision')).toBe(true);
      expect(isOpen('booklets')).toBe(false);
    });

    it.each([
      ['ilegibles', '{mal'],
      ['de bloques que ya no existen', '{"training":false,"tasks":false}'],
    ])('ignora elecciones guardadas %s', async (_, stored) => {
      localStorage.setItem(NAV_CHOICES_STORAGE_KEY, stored);
      grant({ canAdvise: true });
      signIn([]);
      await render();

      expect(isOpen('booklets')).toBe(true);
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
      root.querySelector<HTMLButtonElement>('[data-testid="profile-menu-trigger"]')!.click();
      await fixture.whenStable();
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
    expect(shown.map((toast) => toast.getAttribute('data-kind'))).toEqual(['success', 'error']);

    shown[0]!.querySelector<HTMLButtonElement>('[data-testid="toast-close"] button')!.click();
    await fixture.whenStable();

    expect(toasts.toasts().map((toast) => toast.message)).toEqual(['No se pudo guardar']);
    expect(region.querySelectorAll('[data-testid="toast"]')).toHaveLength(1);
  });

  it('con el puntero sobre un toast, ninguno se cierra solo hasta que sale o se destruye el marco', async () => {
    await render();
    const toasts = TestBed.inject(NotificationToastService);
    const pause = vi.spyOn(toasts, 'pause');
    const resume = vi.spyOn(toasts, 'resume');
    toasts.success('Lista guardada');
    await fixture.whenStable();
    const toast = root.querySelector('[data-testid="toast"]')!;

    toast.dispatchEvent(new Event('pointerenter'));
    await fixture.whenStable();
    expect(pause).toHaveBeenCalledOnce();

    toast.dispatchEvent(new Event('pointerleave'));
    await fixture.whenStable();
    expect(resume).toHaveBeenCalledOnce();

    toast.dispatchEvent(new Event('pointerenter'));
    await fixture.whenStable();
    fixture.destroy();
    expect(resume).toHaveBeenCalledTimes(2);
  });

  it('«Saltar al contenido» lleva el foco al contenido sin salir de la página', async () => {
    await render();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });

    root.querySelector('a[href="#contenido-principal"]')!.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(root.querySelector('main'));
  });
});
