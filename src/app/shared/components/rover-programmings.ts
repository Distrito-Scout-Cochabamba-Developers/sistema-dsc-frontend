import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

/** Programación cursada como Rover sin cuenta y su asistencia por sesión. */
export interface RoverProgramming {
  /** Identificador de la programación. */
  readonly programmingId: number;
  /** Nombre del módulo de formación. */
  readonly moduleName: string;
  /** Sesiones no canceladas; `present` es `null` si la asistencia no está anotada. */
  readonly sessions: readonly {
    readonly partNumber: number;
    readonly date: string;
    readonly present: boolean | null;
  }[];
}

/** Lista de participaciones como Rover sin cuenta con su asistencia (presentational). */
@Component({
  selector: 'app-rover-programmings',
  imports: [BadgeComponent, DscDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ul role="list" class="m-0 list-none divide-y divide-dsc-border p-0">
      @for (programming of programmings(); track programming.programmingId) {
        <li data-testid="rover-programming" class="py-4 first:pt-0 last:pb-0">
          <h3 class="m-0 text-base font-semibold text-dsc-text">{{ programming.moduleName }}</h3>
          @for (session of programming.sessions; track session.partNumber) {
            <div
              data-testid="rover-session"
              [attr.data-present]="session.present"
              class="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-dsc-muted"
            >
              <span>
                Sesión {{ session.partNumber }} ·
                <span class="whitespace-nowrap tabular-nums">{{ session.date | dscDate }}</span>
              </span>
              @if (session.present === null) {
                <app-badge size="sm" color="default">Sin registrar</app-badge>
              } @else if (session.present) {
                <app-badge size="sm" color="success">Presente</app-badge>
              } @else {
                <app-badge size="sm" color="danger">Ausente</app-badge>
              }
            </div>
          } @empty {
            <p class="mt-2 mb-0 text-sm text-dsc-muted">Sin sesiones vigentes.</p>
          }
        </li>
      }
    </ul>
  `,
})
export class RoverProgrammings {
  /** Participaciones, en el orden en que se muestran. */
  readonly programmings = input.required<readonly RoverProgramming[]>();
}
