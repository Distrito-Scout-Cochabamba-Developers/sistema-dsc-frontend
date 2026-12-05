import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import {
  BadgeComponent,
  type BadgeSize,
} from '@shared/components/ui-elements/badge/badge.component';

import { STATUS_BADGE_MAP, type StatusBadgeCode } from './status-badge.map';

export type { StatusBadgeCode } from './status-badge.map';

/**
 * Badge de un estado de dominio con etiqueta y color del mapeo centralizado (presentational).
 *
 * @remarks
 * PROVISIONAL: sustituir por `app-status-badge` de `shared/` cuando se cierre #187.
 *
 * @example
 * <app-status-badge status="PRESENTABLE" />
 */
@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent],
  host: { class: 'inline-block' },
  template: `
    <app-badge
      data-testid="status-badge"
      [attr.data-status]="status()"
      [color]="appearance().color"
      [size]="size()"
      >{{ appearance().label }}</app-badge
    >
  `,
})
export class StatusBadgeComponent {
  /** Estado de dominio a pintar. */
  readonly status = input.required<StatusBadgeCode>();

  /** Tamaño del badge; por defecto `sm`. */
  readonly size = input<BadgeSize>('sm');

  protected readonly appearance = computed(() => STATUS_BADGE_MAP[this.status()]);
}
