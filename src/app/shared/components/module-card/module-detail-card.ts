import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { InstructorBadgeComponent } from '@shared/components/ui-elements/instructor-badge/instructor-badge.component';

import {
  type ModuleProgramming,
  canCancelEnrollment,
  joinNames,
  occupancyLabel,
  programmingDates,
  programmingInstructors,
  programmingLines,
  programmingState,
} from './module-programming';
import { ProgrammingStatus } from './programming-status';
import { TrainingLines } from './training-lines';

/**
 * Versión detallada de una programación: añade estado, disertantes y su propia acción
 * (presentational). Para una lista breve, `app-module-card`.
 */
@Component({
  selector: 'app-module-detail-card',
  imports: [ButtonComponent, InstructorBadgeComponent, ProgrammingStatus, TrainingLines],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  templateUrl: './module-detail-card.html',
})
export class ModuleDetailCard {
  /** Programación a mostrar. */
  readonly programming = input.required<ModuleProgramming>();

  /** Día elegido (`YYYY-MM-DD`): señala qué sesiones caen en él si hay varias. */
  readonly day = input<string | null>(null);

  /** Impide inscribirse y cancelar mientras se guarda un cambio o faltan datos recientes. */
  readonly disabled = input(false);

  /** La persona pide inscribirse. */
  readonly enroll = output<void>();

  /** La persona pide cancelar su inscripción. */
  readonly cancelEnrollment = output<void>();

  protected readonly state = computed(() => programmingState(this.programming()));
  protected readonly lines = computed(() => programmingLines(this.programming()));
  protected readonly mandatoryLevels = computed(() =>
    joinNames(this.programming().mandatoryLevels ?? []),
  );
  protected readonly dates = computed(() => programmingDates(this.programming(), this.day()));
  protected readonly occupancy = computed(() => occupancyLabel(this.programming(), this.state()));
  protected readonly instructors = computed(() => programmingInstructors(this.programming()));
  protected readonly canCancel = computed(
    () => this.state() === 'enrolled' && canCancelEnrollment(this.programming()),
  );

  protected actionLabel(action: string): string {
    return `${action} ${this.programming().moduleName}, ${this.dates()[0]!.text}`;
  }
}
