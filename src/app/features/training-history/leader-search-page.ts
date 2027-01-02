import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { TRAINING_LEVEL_GRANT_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import type { PersonSearchOption } from '@shared/components/form-controls/person-search/person-search';

import { LeaderPicker } from './components/leader-picker/leader-picker';

/**
 * Búsqueda de dirigentes por Carnet de Identidad o nombre para abrir su historial formativo;
 * solo para Secretaría Distrital, Responsable de Formación Distrital y Coordinador de Adultos
 * en el Escultismo (la ruta la protege `roleGuard`). A los dos últimos les ofrece además el
 * registro manual de un nivel.
 */
@Component({
  selector: 'app-leader-search-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LeaderPicker, RouterLink],
  template: `
    <section class="mx-auto max-w-3xl flex flex-col gap-6 md:gap-8 px-4 py-6 md:px-8 md:py-10">
      <header class="border-b border-dsc-border pb-5">
        <h1 class="m-0 text-headline-lg font-bold tracking-tight text-dsc-text md:text-headline-lg-desktop">
          Módulos y niveles de dirigentes
        </h1>
        <p class="mt-2 mb-0 max-w-2xl text-body text-dsc-muted">
          Busca a un dirigente para consultar sus niveles de formación y sus módulos aprobados.
        </p>
        @if (canGrantLevels()) {
          <a
            data-testid="register-level-link"
            routerLink="/formacion/dirigentes/registrar-nivel"
            class="mt-4 inline-flex min-h-11 items-center rounded-lg border border-dsc-primary px-4 py-2 text-sm font-medium text-dsc-primary-hover transition-colors hover:bg-dsc-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dsc-primary focus-visible:ring-offset-2 md:min-h-10"
          >
            Registrar un nivel
          </a>
        }
      </header>
      <app-leader-picker
        data-testid="leader-search"
        inputId="leader-search-input"
        (leaderSelected)="openHistory($event)"
      />
    </section>
  `,
})
export class LeaderSearchPage {
  private readonly auth = inject(AuthSessionService);
  private readonly router = inject(Router);

  protected readonly canGrantLevels = computed(() =>
    this.auth.hasAnyRole(...TRAINING_LEVEL_GRANT_ROLES),
  );

  protected openHistory(leader: PersonSearchOption): void {
    void this.router.navigate(['/formacion/dirigentes', leader.personId, 'historial']);
  }
}
