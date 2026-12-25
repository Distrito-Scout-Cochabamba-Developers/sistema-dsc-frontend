import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';

import { badgeUrl } from '../../services/specialty-catalog.service';
import type { Specialty } from '../../specialty.models';

/**
 * Insignia original de una especialidad (presentational). El contenedor fija el tamaño.
 *
 * @example
 * <app-specialty-badge class="size-32" [specialty]="specialty" />
 */
@Component({
  selector: 'app-specialty-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block shrink-0' },
  template: `
    <img
      data-testid="specialty-badge"
      class="size-full object-contain"
      [attr.loading]="lazy() ? 'lazy' : null"
      [src]="src()"
      [alt]="decorative() ? '' : 'Insignia de ' + specialty().name"
    />
  `,
})
export class SpecialtyBadge {
  readonly specialty = input.required<Specialty>();

  /** `true` cuando el nombre ya acompaña a la imagen en el mismo enlace. */
  readonly decorative = input(false, { transform: booleanAttribute });

  /** `true` en listas largas: descarga la imagen al acercarse a la pantalla. */
  readonly lazy = input(false, { transform: booleanAttribute });

  protected readonly src = computed(() => badgeUrl(this.specialty()));
}
