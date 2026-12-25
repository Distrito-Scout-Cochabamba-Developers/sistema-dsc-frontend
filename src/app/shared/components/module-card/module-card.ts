import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideAward, lucideCircleCheck } from '@ng-icons/lucide';

import {
  type ModuleProgramming,
  joinNames,
  occupancyLabel,
  programmingDates,
  programmingLines,
  programmingState,
} from './module-programming';
import { TrainingLines } from './training-lines';

/** Qué significa el módulo para los niveles de la persona. */
interface ModuleRequirement {
  readonly kind: 'approved' | 'own' | 'other';
  readonly levels: string;
  readonly several: boolean;
}

/**
 * Versión minimalista de una programación: lo necesario para reconocerla y decidir, sin borde ni
 * disertantes (presentational). Para el detalle, `app-module-detail-card`.
 *
 * @remarks
 * La acción o el estado se proyectan como contenido: a la derecha, o debajo si el contenedor es
 * angosto. La superficie y la separación las pone la lista que la usa.
 *
 * @example
 * <app-module-card [programming]="programming">
 *   <app-button label="Inscribirme" (clicked)="enroll()" />
 * </app-module-card>
 */
@Component({
  selector: 'app-module-card',
  imports: [NgIcon, TrainingLines],
  providers: [provideIcons({ lucideAward, lucideCircleCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: '@container block' },
  templateUrl: './module-card.html',
})
export class ModuleCard {
  /** Programación a mostrar. */
  readonly programming = input.required<ModuleProgramming>();

  /** Códigos de los niveles que la persona busca obtener; se destacan si el módulo es obligatorio. */
  readonly levels = input<ReadonlySet<string>>(new Set());

  /** La persona ya aprobó el módulo y puede presentarlo hoy. */
  readonly approved = input(false);

  protected readonly lines = computed(() => programmingLines(this.programming()));
  protected readonly dates = computed(() => programmingDates(this.programming()));
  protected readonly occupancy = computed(() =>
    occupancyLabel(this.programming(), programmingState(this.programming())),
  );

  protected readonly requirement = computed<ModuleRequirement | null>(() => {
    if (this.approved()) {
      return { kind: 'approved', levels: '', several: false };
    }
    const mandatory = this.programming().mandatoryLevels ?? [];
    const own = mandatory.filter(({ code }) => this.levels().has(code));
    const shown = own.length > 0 ? own : mandatory;
    return shown.length > 0
      ? {
          kind: own.length > 0 ? 'own' : 'other',
          levels: joinNames(shown),
          several: shown.length > 1,
        }
      : null;
  });
}
