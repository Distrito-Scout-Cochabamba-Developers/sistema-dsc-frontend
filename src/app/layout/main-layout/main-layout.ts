/**
 * Shell DSC: navbar, contenido y footer alineados al diseño de asistencia.
 * Sin lógica de negocio; solo composición estructural.
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  type IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';

import {
  BOOKLET_SUPERVISION_ROLES,
  CURRICULUM_CONFIG_ROLES,
  LEVEL_CONFIRMATION_ROLES,
  TRAINING_CATALOG_ROLES,
  TRAINING_HISTORY_READER_ROLES,
} from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { DscLogoBadge } from '@shared/components/dsc-logo-badge';
import { ToastContainer } from '@shared/components/feedback/toast-container/toast-container';

import { NotificationInbox } from '../notification-inbox/notification-inbox';
import { readNavChoices, writeNavChoices } from './nav-choices.storage';

/**
 * Enlace de la navegación de funcionalidades (sidebar y menú móvil).
 */
export interface FeatureNavLink {
  /** Ruta absoluta del enlace. */
  readonly path: string;
  /** Texto visible, según el vocabulario de `GLOSSARY.md`. */
  readonly label: string;
  /** Si es `true`, solo se marca activo en la ruta exacta (no en sus subrutas). */
  readonly exact?: boolean;
}

/** Bloque plegable de la navegación de funcionalidades. */
export interface FeatureNavGroup {
  readonly id: 'training' | 'tasks' | 'modules' | 'supervision';
  readonly label: string;
  /** Si se muestra abierto mientras la persona no elija otra cosa. */
  readonly openByDefault: boolean;
  readonly links: readonly FeatureNavLink[];
}

/**
 * Layout principal: encabezado, navegación de funcionalidades y outlet.
 *
 * @remarks
 * En móvil la navegación vive en un panel desplegable abierto por el botón «Menú»;
 * en escritorio se muestra como sidebar. Ambas vistas consumen `featureGroups`.
 * Publica en `--header-height` el alto real del encabezado, sin el menú abierto.
 */
@Component({
  selector: 'app-main-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, DscLogoBadge, NgTemplateOutlet, ButtonComponent, ToastContainer, NotificationInbox],
  templateUrl: './main-layout.html',
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '[style.--header-height]': 'headerHeight()',
  },
})
export class MainLayout {
  /** Sesión real hidratada desde JWT (storage + `/me`) o login. */
  protected readonly auth = inject(AuthSessionService);
  protected readonly router = inject(Router);
  /** Toasts globales que se pintan en `app-toast-container`. */
  protected readonly toasts = inject(NotificationToastService);

  private readonly document = inject(DOCUMENT);

  /** Id del panel de navegación móvil (destino de `aria-controls`). */
  protected readonly mobileMenuId = 'menu-movil';

  /** Coincidencia exacta de ruta (ignorando query params) para evitar falsos activos en subrutas compartidas. */
  protected readonly exactPathMatch: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  };

  /** Coincidencia por prefijo de ruta (comportamiento habitual del menú). */
  protected readonly subsetPathMatch: IsActiveMatchOptions = {
    paths: 'subset',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  };

  /** Enlaces públicos del encabezado; en móvil con sesión se listan dentro del menú. */
  protected readonly primaryLinks: readonly FeatureNavLink[] = [
    { path: '/calendario', label: 'Calendario' },
    { path: '/especialidades', label: 'Especialidades' },
    { path: '/', label: 'Inicio' },
  ];

  /** Estado del menú móvil. */
  protected readonly menuOpen = signal(false);

  private readonly headerBar = viewChild.required<ElementRef<HTMLElement>>('headerBar');

  protected readonly headerHeight = signal<string | null>(null);

  private readonly menuButton = viewChild<ButtonComponent>('menuButton');

  /** Indica si el usuario autenticado puede administrar requisitos de formación. */
  protected readonly canManageCurriculum = computed(() =>
    this.auth.hasAnyRole(...CURRICULUM_CONFIG_ROLES),
  );

  /** Indica si puede abrir programaciones y editar el catálogo de módulos. */
  protected readonly canManageCatalog = computed(() =>
    this.auth.hasAnyRole(...TRAINING_CATALOG_ROLES),
  );

  /**
   * Funcionalidades por bloque: las personales para toda sesión (ni el Disertante, ni el Asesor
   * Personal de Formación, ni el Revisor tienen rol de acceso) y las de gestión según rol.
   */
  protected readonly featureGroups = computed<readonly FeatureNavGroup[]>(() => {
    const supervises = this.auth.hasAnyRole(...BOOKLET_SUPERVISION_ROLES);
    const only = (visible: boolean, path: string, label: string): readonly FeatureNavLink[] =>
      visible ? [{ path, label }] : [];

    const groups: readonly FeatureNavGroup[] = [
      {
        id: 'training',
        label: 'Mi formación',
        openByDefault: true,
        links: [
          // `/formacion/cuadernillo/:id/envios` también la abren el asesor y el revisor.
          { path: '/formacion/cuadernillo', label: 'Mi cuadernillo', exact: true },
          { path: '/formacion/historial', label: 'Mi historial formativo' },
          { path: '/perfil/historial', label: 'Mi historial de rama' },
        ],
      },
      {
        id: 'tasks',
        label: 'Mis tareas',
        openByDefault: true,
        links: [
          { path: '/formacion/asesorias', label: 'Mis asesorías' },
          { path: '/formacion/revisiones', label: 'Mis revisiones' },
          { path: '/formacion/asistencia', label: 'Listas de asistencia' },
        ],
      },
      {
        id: 'modules',
        label: 'Módulos',
        openByDefault: false,
        links: [
          ...only(
            this.auth.hasRole('DISTRICT_SECRETARY'),
            '/secretaria/inscripciones',
            'Inscripción a módulos de formación',
          ),
          ...only(this.canManageCatalog(), '/admin/modulos', 'Módulos de formación'),
          ...only(this.canManageCatalog(), '/admin/programaciones', 'Módulos programados'),
          ...only(this.canManageCatalog(), '/admin/lugares', 'Lugares'),
          ...only(this.canManageCurriculum(), '/admin/requisitos-formacion', 'Requisitos de formación'),
        ],
      },
      {
        id: 'supervision',
        label: 'Supervisión',
        openByDefault: false,
        links: [
          ...only(supervises, '/formacion/seguimiento', 'Seguimiento de cuadernillos'),
          ...only(
            this.auth.hasAnyRole(...LEVEL_CONFIRMATION_ROLES),
            '/formacion/confirmacion-niveles',
            'Confirmación de niveles',
          ),
          ...only(supervises, '/formacion/vinculos', 'Vínculos de asesoría'),
          ...only(supervises, '/formacion/comision-revisora', 'Comisión Revisora'),
          ...only(
            this.auth.hasAnyRole(...TRAINING_HISTORY_READER_ROLES),
            '/formacion/dirigentes',
            'Historial formativo de dirigentes',
          ),
        ],
      },
    ];
    return groups.filter(({ links }) => links.length > 0);
  });

  private readonly currentPath = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.pathOf(this.router.url)),
    ),
    { initialValue: this.pathOf(this.router.url) },
  );

  private readonly activeGroupId = computed(() => {
    const current = this.currentPath();
    return this.featureGroups().find(({ links }) =>
      links.some(
        ({ path, exact }) => current === path || (!exact && current.startsWith(`${path}/`)),
      ),
    )?.id;
  });

  /** Bloque de la página actual, abierto hasta que la persona lo cierre. */
  private readonly revealedGroupId = signal<FeatureNavGroup['id'] | undefined>(undefined);

  private readonly groupChoices = signal(readNavChoices());

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closeMenu());
    effect(() => this.revealedGroupId.set(this.activeGroupId()));
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const bar = this.headerBar().nativeElement;
      const observer = new ResizeObserver(() => this.headerHeight.set(`${bar.offsetHeight}px`));
      observer.observe(bar);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected isGroupOpen({ id, openByDefault }: FeatureNavGroup): boolean {
    return this.revealedGroupId() === id || (this.groupChoices()[id] ?? openByDefault);
  }

  /** Abre o cierra un bloque y recuerda la elección. */
  protected toggleGroup(group: FeatureNavGroup): void {
    const open = !this.isGroupOpen(group);
    if (!open && this.revealedGroupId() === group.id) {
      this.revealedGroupId.set(undefined);
    }
    this.groupChoices.update((choices) => ({ ...choices, [group.id]: open }));
    writeNavChoices(this.groupChoices());
  }

  private pathOf(url: string): string {
    return url.split(/[?#]/, 1)[0] ?? url;
  }

  /** Abre o cierra el menú móvil. */
  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  /** Cierra el menú móvil (clic en enlace, navegación o logout). */
  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  /** Escape cierra el menú abierto y devuelve el foco al botón «Menú». */
  protected onEscape(): void {
    if (!this.menuOpen()) {
      return;
    }
    this.closeMenu();
    this.menuButton()?.focus();
  }

  /**
   * Sale de la página actual y cierra la sesión en el cliente (borra el JWT local).
   * El token sigue válido en el servidor hasta `exp`; no hay logout en la API.
   *
   * @remarks
   * Navega antes de borrar la sesión: así la página privada se desmonta y sus guards
   * `canDeactivate` pueden cancelar la salida, en cuyo caso la sesión sigue.
   */
  protected async onLogout(): Promise<void> {
    this.closeMenu();
    try {
      await this.router.navigateByUrl('/');
    } catch {
      // Sin red puede faltar el código del inicio: recargar también quita la página privada.
      this.auth.clearSession();
      this.document.location.assign('/');
      return;
    }
    // El resultado no distingue una salida cancelada de estar ya en el inicio; la URL sí.
    if (this.router.url !== '/') {
      return;
    }
    this.auth.clearSession();
    // Un aviso puede nombrar a otras personas.
    this.toasts.toasts().forEach(({ id }) => this.toasts.dismiss(id));
  }
}
