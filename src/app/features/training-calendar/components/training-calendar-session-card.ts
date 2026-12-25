/**
 * Tarjeta de programación: estado, sesiones, disertante, cupos e inscripción propia.
 */
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  BadgeComponent,
  type BadgeColor,
  type BadgeVariant,
} from '@shared/components/ui-elements/badge/badge.component';
import { InstructorBadgeComponent } from '@shared/components/ui-elements/instructor-badge/instructor-badge.component';
import { sessionWhen } from '@shared/utils/session-when';

import { isoDateTimeToLocalDate } from '../calendar-month.utils';
import {
  assignedCalendarInstructors,
  canCancelEnrollment,
  canEnroll,
  mandatoryLevelNames,
  sessionBadge,
  sessionBadgeLabel,
  sessionLines,
  sessionSeatsLabel,
} from '../calendar-session.utils';
import type { CalendarSessionApiDto, CalendarSessionBadge } from '../training-calendar.models';
import { TrainingCalendarLines } from './training-calendar-lines';

@Component({
  selector: 'app-training-calendar-session-card',
  imports: [BadgeComponent, ButtonComponent, InstructorBadgeComponent, TrainingCalendarLines],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './training-calendar-session-card.html',
})
export class TrainingCalendarSessionCard {
  /** Programación a mostrar. */
  readonly session = input.required<CalendarSessionApiDto>();

  /** Día elegido (`YYYY-MM-DD`): señala qué sesiones caen en él si la programación tiene varias. */
  readonly day = input<string | null>(null);

  /** El usuario quiere inscribirse. */
  readonly enroll = output<CalendarSessionApiDto>();

  /** El usuario quiere cancelar su inscripción. */
  readonly cancelEnrollment = output<CalendarSessionApiDto>();

  protected readonly badge = computed(() => sessionBadge(this.session()));

  /** Lista deduplicada de disertantes asignados a la programación. */
  protected readonly assignedInstructors = computed(() =>
    assignedCalendarInstructors(this.session()),
  );

  protected readonly lines = computed(() => sessionLines(this.session()));
  protected readonly mandatoryLevels = computed(() => mandatoryLevelNames(this.session()));

  /** Una línea por sesión. */
  protected readonly when = computed(() => {
    const schedules = this.session().schedules ?? [];
    const day = schedules.length > 1 ? this.day() : null;
    return sessionWhen(this.session()).map((text, index) => ({
      text,
      onDay: day !== null && isoDateTimeToLocalDate(schedules[index]!.startsAt) === day,
    }));
  });
  protected readonly sessionBadgeLabel = sessionBadgeLabel;
  protected readonly sessionSeatsLabel = sessionSeatsLabel;
  protected readonly canEnroll = canEnroll;
  protected readonly canCancelEnrollment = canCancelEnrollment;

  protected readonly badgeStyle = computed(() => this.badgeStyleFor(this.badge()));

  /**
   * Variante y color del `app-badge` compartido según estado.
   *
   * @param badge - Estado visual.
   */
  private badgeStyleFor(badge: CalendarSessionBadge): { variant: BadgeVariant; color: BadgeColor } {
    switch (badge) {
      case 'available':
        return { variant: 'soft', color: 'primary' };
      case 'enrolled':
        return { variant: 'solid', color: 'primary' };
      case 'full':
        return { variant: 'soft', color: 'warning' };
      case 'closed':
      case 'finished':
        return { variant: 'soft', color: 'default' };
      case 'cancelled':
        return { variant: 'soft', color: 'danger' };
    }
  }
}
