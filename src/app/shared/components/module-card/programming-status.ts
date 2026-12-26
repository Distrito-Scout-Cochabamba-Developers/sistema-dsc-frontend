import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import {
  BadgeComponent,
  type BadgeColor,
} from '@shared/components/ui-elements/badge/badge.component';

import type { ProgrammingState } from './module-programming';

const STATES: Readonly<
  Record<ProgrammingState, { readonly label: string; readonly color: BadgeColor }>
> = {
  open: { label: 'Disponible', color: 'success' },
  enrolled: { label: 'Inscrito', color: 'primary' },
  instructor: { label: 'Eres disertante', color: 'info' },
  full: { label: 'Cupo lleno', color: 'warning' },
  closed: { label: 'Inscripción cerrada', color: 'default' },
  finished: { label: 'Finalizado', color: 'default' },
  cancelled: { label: 'Cancelado', color: 'danger' },
};

/** Insignia con la situación de una programación (presentational). */
@Component({
  selector: 'app-programming-status',
  imports: [BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block shrink-0', '[attr.data-state]': 'state()' },
  template: `
    <app-badge
      size="sm"
      [color]="badge().color"
      [variant]="state() === 'enrolled' ? 'solid' : 'soft'"
      >{{ badge().label }}</app-badge
    >
  `,
})
export class ProgrammingStatus {
  /** Situación a mostrar. */
  readonly state = input.required<ProgrammingState>();

  protected readonly badge = computed(() => STATES[this.state()]);
}
