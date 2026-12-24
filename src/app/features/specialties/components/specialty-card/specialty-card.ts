import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { specialtyPath } from '../../services/specialty-catalog';
import type { Specialty } from '../../specialty.models';
import { SpecialtyBadge } from '../specialty-badge/specialty-badge';

/** Insignia y nombre de una especialidad que llevan a su ficha (presentational). */
@Component({
  selector: 'app-specialty-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SpecialtyBadge],
  host: { class: 'block h-full' },
  template: `
    <a
      data-testid="specialty-card"
      [routerLink]="path()"
      class="group flex h-full flex-col items-center gap-3 rounded-xl border border-dsc-border bg-dsc-background px-3 py-4 text-center text-dsc-text no-underline transition-colors hover:border-dsc-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dsc-primary-hover"
    >
      <app-specialty-badge class="size-24 md:size-28" [specialty]="specialty()" decorative lazy />
      <span
        class="max-w-full text-base leading-snug font-semibold text-balance wrap-break-word underline-offset-4 group-hover:underline"
        >{{ specialty().name }}</span
      >
    </a>
  `,
})
export class SpecialtyCard {
  readonly specialty = input.required<Specialty>();

  protected readonly path = computed(() => specialtyPath(this.specialty()));
}
