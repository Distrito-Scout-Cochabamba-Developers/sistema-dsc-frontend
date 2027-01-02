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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';

import {
  ATTENDANCE_REGISTRATION_ROLES,
  BOOKLET_SUPERVISION_ROLES,
  CURRICULUM_CONFIG_ROLES,
  LEVEL_CONFIRMATION_ROLES,
  TRAINING_CATALOG_ROLES,
  TRAINING_HISTORY_READER_ROLES,
} from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { CapabilitiesService } from '@core/services/capabilities.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { DscLogoBadge } from '@shared/components/dsc-logo-badge';
import { ToastContainer } from '@shared/components/feedback/toast-container/toast-container';

import { type NavLink, hasActiveLink, injectCurrentPath, linkMatchOptions } from '../nav-link';
import { NotificationInbox } from '../notification-inbox/notification-inbox';
import { ProfileMenu } from '../profile-menu/profile-menu';
import { readNavChoices, writeNavChoices } from './nav-choices.storage';

/** Bloque plegable de la navegación de funcionalidades. */
export interface FeatureNavGroup {
  readonly id: 'booklets' | 'modules' | 'supervision';
  readonly label: string;
  /** Si se muestra abierto mientras la persona no elija otra cosa. */
  readonly openByDefault: boolean;
  readonly links: readonly NavLink[];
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
  imports: [RouterLink, RouterLinkActive, RouterOutlet, DscLogoBadge, NgTemplateOutlet, ButtonComponent, ToastContainer, NotificationInbox, ProfileMenu],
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

  private readonly capabilities = inject(CapabilitiesService);
  private readonly document = inject(DOCUMENT);

  /** Id del panel de navegación móvil (destino de `aria-controls`). */
  protected readonly mobileMenuId = 'menu-movil';

  protected readonly linkMatchOptions = linkMatchOptions;

  /** Enlaces públicos del encabezado; en móvil con sesión se listan dentro del menú. */
  protected readonly primaryLinks: readonly NavLink[] = [
    { path: '/calendario', label: 'Calendario' },
    { path: '/especialidades', label: 'Especialidades' },
    { path: '/', label: 'Inicio', exact: true },
  ];

  /** Estado del menú móvil. */
  protected readonly menuOpen = signal(false);

  private readonly headerBar = viewChild.required<ElementRef<HTMLElement>>('headerBar');

  protected readonly headerHeight = signal<string | null>(null);

  private readonly menuButton = viewChild<ButtonComponent>('menuButton');

  /**
   * Funcionalidades por bloque, en orden alfabético y solo las que conciernen a la persona: por rol
   * o, si no hay rol que las dé (Disertante, Asesor Personal de Formación, Revisor), por su función.
   */
  protected readonly featureGroups = computed<readonly FeatureNavGroup[]>(() => {
    const isSecretary = this.auth.hasRole('DISTRICT_SECRETARY');
    const managesCatalog = this.auth.hasAnyRole(...TRAINING_CATALOG_ROLES);
    const managesCurriculum = this.auth.hasAnyRole(...CURRICULUM_CONFIG_ROLES);
    const supervises = this.auth.hasAnyRole(...BOOKLET_SUPERVISION_ROLES);
    const takesAttendance =
      this.auth.hasAnyRole(...ATTENDANCE_REGISTRATION_ROLES) || this.capabilities.canTakeAttendance();
    const only = (visible: boolean, path: string, label: string): readonly NavLink[] =>
      visible ? [{ path, label }] : [];

    const groups: readonly FeatureNavGroup[] = [
      {
        id: 'booklets',
        label: 'Cuadernillos',
        openByDefault: true,
        links: [
          ...only(this.capabilities.canAdvise(), '/formacion/asesorias', 'Mis asesorías'),
          ...only(this.capabilities.canReview(), '/formacion/revisiones', 'Mis revisiones'),
        ],
      },
      {
        id: 'modules',
        label: 'Módulos',
        // Para quien solo anota asistencia es una tarea personal, no de gestión.
        openByDefault: !isSecretary && !managesCatalog && !managesCurriculum,
        links: [
          ...only(isSecretary, '/secretaria/dirigentes', 'Alta y promoción de dirigentes'),
          ...only(isSecretary, '/secretaria/inscripciones', 'Inscripción a módulos de formación'),
          ...only(takesAttendance, '/formacion/asistencia', 'Lista de asistencia a módulos'),
          ...only(managesCatalog, '/admin/lugares', 'Lugares'),
          ...only(managesCatalog, '/admin/modulos', 'Módulos de formación'),
          ...only(managesCatalog, '/admin/programaciones', 'Módulos programados'),
          ...only(managesCurriculum, '/admin/requisitos-formacion', 'Requisitos de formación'),
        ],
      },
      {
        id: 'supervision',
        label: 'Supervisión',
        openByDefault: false,
        links: [
          ...only(supervises, '/formacion/comision-revisora', 'Comisión Revisora'),
          ...only(
            this.auth.hasAnyRole(...LEVEL_CONFIRMATION_ROLES),
            '/formacion/confirmacion-niveles',
            'Confirmación de niveles',
          ),
          ...only(
            this.auth.hasAnyRole(...TRAINING_HISTORY_READER_ROLES),
            '/formacion/dirigentes',
            'Módulos y niveles de dirigentes',
          ),
          ...only(supervises, '/formacion/seguimiento', 'Seguimiento de cuadernillos'),
          ...only(supervises, '/formacion/vinculos', 'Vínculos de asesoría'),
        ],
      },
    ];
    return groups.filter(({ links }) => links.length > 0);
  });

  private readonly currentPath = injectCurrentPath();

  private readonly activeGroupId = computed(
    () => this.featureGroups().find(({ links }) => hasActiveLink(links, this.currentPath()))?.id,
  );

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
    destroyRef.onDestroy(() => this.toasts.resume());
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

  /** Cierra el menú móvil al abrir otro panel del encabezado: solo uno a la vez. */
  protected onProfileToggle(open: boolean): void {
    if (open) {
      this.closeMenu();
    }
  }

  /** La campana avisa de asignaciones nuevas, que pueden sumar enlaces a la navegación. */
  protected onInboxToggle(open: boolean): void {
    if (open) {
      this.closeMenu();
      this.capabilities.refresh();
    }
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
