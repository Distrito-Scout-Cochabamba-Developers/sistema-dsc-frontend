/**
 * Shell DSC: navbar, contenido y footer alineados al diseño de asistencia.
 * Sin lógica de negocio; solo composición estructural.
 */
import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  type IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';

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

/**
 * Layout principal: encabezado, navegación de funcionalidades y outlet.
 *
 * @remarks
 * En móvil la navegación vive en un panel desplegable abierto por el botón «Menú»;
 * en escritorio se muestra como sidebar. Ambas vistas consumen `featureLinks`.
 */
@Component({
  selector: 'app-main-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, DscLogoBadge, NgTemplateOutlet, ButtonComponent, ToastContainer, NotificationInbox],
  templateUrl: './main-layout.html',
  host: { '(document:keydown.escape)': 'onEscape()' },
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
    { path: '/', label: 'Inicio' },
  ];

  /** Estado del menú móvil. */
  protected readonly menuOpen = signal(false);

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
   * Enlaces de funcionalidades: los de gestión según rol; «Listas de asistencia», «Mi historial»,
   * «Mi historial formativo», «Mi cuadernillo», «Mis asesorías» y «Mis revisiones» para toda sesión
   * (ni el Disertante, ni el Asesor Personal de Formación, ni el Revisor tienen rol de acceso).
   */
  protected readonly featureLinks = computed<readonly FeatureNavLink[]>(() => {
    const links: FeatureNavLink[] = [];
    if (this.auth.hasRole('DISTRICT_SECRETARY')) {
      links.push({ path: '/secretaria/inscripciones', label: 'Inscripción a módulos de formación' });
    }
    if (this.canManageCatalog()) {
      links.push({ path: '/admin/modulos', label: 'Módulos de formación' });
    }
    if (this.canManageCurriculum()) {
      links.push({ path: '/admin/requisitos-formacion', label: 'Requisitos de formación' });
    }
    if (this.auth.hasAnyRole(...BOOKLET_SUPERVISION_ROLES)) {
      links.push({ path: '/formacion/comision-revisora', label: 'Comisión Revisora' });
    }
    if (this.auth.hasAnyRole(...TRAINING_HISTORY_READER_ROLES)) {
      links.push({ path: '/formacion/dirigentes', label: 'Historial formativo de dirigentes' });
    }
    if (this.auth.hasAnyRole(...BOOKLET_SUPERVISION_ROLES)) {
      links.push({ path: '/formacion/seguimiento', label: 'Seguimiento de cuadernillos' });
      links.push({ path: '/formacion/vinculos', label: 'Vínculos de asesoría' });
    }
    if (this.auth.hasAnyRole(...LEVEL_CONFIRMATION_ROLES)) {
      links.push({ path: '/formacion/confirmacion-niveles', label: 'Confirmación de niveles' });
    }
    links.push({ path: '/formacion/asistencia', label: 'Listas de asistencia' });
    links.push({ path: '/perfil/historial', label: 'Mi historial' });
    links.push({ path: '/formacion/historial', label: 'Mi historial formativo' });
    // `/formacion/cuadernillo/:id/envios` también la abren el asesor y el revisor.
    links.push({ path: '/formacion/cuadernillo', label: 'Mi cuadernillo', exact: true });
    links.push({ path: '/formacion/asesorias', label: 'Mis asesorías' });
    links.push({ path: '/formacion/revisiones', label: 'Mis revisiones' });
    return links;
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closeMenu());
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
