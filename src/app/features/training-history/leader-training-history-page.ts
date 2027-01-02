import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { PRIOR_MODULE_REGISTRATION_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';

import { PriorModuleDialog } from './components/prior-module-dialog/prior-module-dialog';
import { TrainingHistoryPage } from './training-history-page';
import type { TrainingHistoryLeaderDto } from './training-history.models';

/**
 * Historial formativo de otro dirigente para los roles lectores (ruta
 * `/formacion/dirigentes/:personId/historial`, protegida por `roleGuard`).
 *
 * @remarks
 * Reutiliza {@link TrainingHistoryPage} y añade en su cabecera la vuelta a la búsqueda, el enlace
 * a sus niveles vigentes y retirados y, solo para el Responsable de Formación Distrital, el registro de un módulo previo al sistema; tras
 * registrarlo recarga el historial.
 */
@Component({
  selector: 'app-leader-training-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, PriorModuleDialog, RouterLink, TrainingHistoryPage],
  template: `
    <app-training-history-page [personId]="personId()" (leaderLoaded)="leader.set($event)">
      <div trainingHistoryActions class="flex flex-wrap items-center gap-3">
        <a
          data-testid="back-to-leader-search"
          routerLink="/formacion/dirigentes"
          class="inline-flex min-h-11 md:min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-dsc-dark underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dsc-primary"
        >
          <span aria-hidden="true">←</span> Buscar otro dirigente
        </a>
        @if (leader()) {
          <a
            data-testid="leader-levels"
            [routerLink]="['/formacion/dirigentes', personId(), 'niveles']"
            class="inline-flex min-h-11 md:min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-dsc-dark underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dsc-primary"
          >
            Ver niveles vigentes y retirados
          </a>
        }
        @if (canRegisterPriorModule() && leader()) {
          <app-button data-testid="register-prior-module" (clicked)="registering.set(true)">
            Registrar módulo previo
          </app-button>
        }
      </div>
    </app-training-history-page>

    @if (canRegisterPriorModule()) {
      <app-prior-module-dialog
        [open]="registering()"
        [personId]="personId()"
        [leaderName]="leader()?.fullName ?? ''"
        (registered)="onRegistered()"
        (closed)="registering.set(false)"
      />
    }
  `,
})
export class LeaderTrainingHistoryPage {
  private readonly auth = inject(AuthSessionService);

  /** Dirigente cuyo historial se consulta (parámetro de ruta). */
  readonly personId = input.required<number, unknown>({ transform: numberAttribute });

  private readonly historyPage = viewChild(TrainingHistoryPage);

  protected readonly leader = signal<TrainingHistoryLeaderDto | null>(null);

  protected readonly canRegisterPriorModule = computed(() =>
    this.auth.hasAnyRole(...PRIOR_MODULE_REGISTRATION_ROLES),
  );

  protected readonly registering = signal(false);

  protected onRegistered(): void {
    this.registering.set(false);
    this.historyPage()?.reload();
  }
}
