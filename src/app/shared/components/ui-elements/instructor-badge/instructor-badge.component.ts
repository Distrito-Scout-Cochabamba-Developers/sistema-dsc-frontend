import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import {
  BadgeComponent,
  type BadgeColor,
  type BadgeSize,
} from '../badge/badge.component';

/**
 * Tipificación visual de disertante admitida por {@link InstructorBadgeComponent}.
 */
export type InstructorBadgeType = 'INTERNAL' | 'EXTERNAL';

/**
 * Insignia reutilizable que diferencia visual y textualmente a un disertante
 * interno (dirigente con cuenta activa) de un disertante externo (sin cuenta).
 *
 * Compone {@link BadgeComponent} dentro de `shared` y no contiene lógica de negocio.
 */
@Component({
  selector: 'app-instructor-badge',
  standalone: true,
  imports: [BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block' },
  template: `
    <app-badge [size]="size()" variant="soft" [color]="badgeColor()" [dot]="true">
      {{ label() }}
    </app-badge>
  `,
})
export class InstructorBadgeComponent {
  /** Tipo de disertante a representar (`INTERNAL` o `EXTERNAL`). */
  readonly type = input.required<InstructorBadgeType>();

  /** Tamaño visual de la insignia. */
  readonly size = input<BadgeSize>('sm');

  /** Etiqueta legible mostrada dentro de la insignia. */
  protected readonly label = computed(() =>
    this.type() === 'INTERNAL' ? 'Interno' : 'Externo',
  );

  /** Color semántico aplicado al badge compartido según el tipo. */
  protected readonly badgeColor = computed<BadgeColor>(() =>
    this.type() === 'INTERNAL' ? 'info' : 'warning',
  );
}
