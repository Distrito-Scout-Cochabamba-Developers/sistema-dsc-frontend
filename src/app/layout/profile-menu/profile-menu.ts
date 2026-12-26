import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleUser } from '@ng-icons/lucide';
import { filter } from 'rxjs';

import { type NavLink, hasActiveLink, injectCurrentPath, linkMatchOptions } from '../nav-link';

/** Páginas personales, en orden alfabético. */
const PROFILE_LINKS: readonly NavLink[] = [
  // `/formacion/cuadernillo/:id/envios` también la abren el asesor y el revisor.
  { path: '/formacion/cuadernillo', label: 'Mi cuadernillo', exact: true },
  { path: '/perfil/historial', label: 'Mi historial de rama' },
  { path: '/formacion/historial', label: 'Mi historial formativo' },
];

/**
 * Menú personal del encabezado: páginas de la propia formación y cierre de sesión.
 * El padre decide cómo se cierra la sesión.
 */
@Component({
  selector: 'app-profile-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, RouterLink, RouterLinkActive],
  providers: [provideIcons({ lucideCircleUser })],
  templateUrl: './profile-menu.html',
  host: {
    class: 'relative inline-block',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'close(true)',
  },
})
export class ProfileMenu {
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);

  /** La persona pidió cerrar sesión. */
  readonly signOut = output<void>();

  /** Notifica cuando el panel se abre o se cierra. */
  readonly panelOpenChange = output<boolean>();

  protected readonly links = PROFILE_LINKS;
  protected readonly linkMatchOptions = linkMatchOptions;
  protected readonly panelId = 'menu-perfil';
  protected readonly open = signal(false);

  private readonly currentPath = injectCurrentPath();

  /** La página abierta es una de las del menú. */
  protected readonly active = computed(() => hasActiveLink(PROFILE_LINKS, this.currentPath()));

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.close());
  }

  protected toggle(): void {
    this.open.update((open) => !open);
    this.panelOpenChange.emit(this.open());
  }

  protected close(restoreFocus = false): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    this.panelOpenChange.emit(false);
    if (restoreFocus) {
      this.trigger().nativeElement.focus();
    }
  }

  protected onDocumentClick({ target }: MouseEvent): void {
    if (target instanceof Node && !this.hostRef.nativeElement.contains(target)) {
      this.close();
    }
  }

  protected onSignOut(): void {
    // Una página con cambios sin guardar puede cancelar la salida: el foco no debe perderse.
    this.close(true);
    this.signOut.emit();
  }
}
