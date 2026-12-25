import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { relatedSpecialties } from '../../services/related-specialties';
import type { BranchCatalog, Specialty } from '../../specialty.models';
import { SpecialtyCard } from '../specialty-card/specialty-card';

/** Sugerencias al final de una ficha (presentational). Sin candidatas no ocupa espacio; no se imprime. */
@Component({
  selector: 'app-related-specialties',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SpecialtyCard],
  host: { class: 'block empty:hidden print:hidden' },
  template: `
    @if (related().length > 0) {
      <section
        data-testid="related-specialties"
        class="flex flex-col gap-3"
        aria-labelledby="relacionadas"
      >
        <h2 id="relacionadas" class="m-0 text-xl font-bold text-balance">
          También te puede gustar
        </h2>
        <ul role="list" class="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 md:gap-6">
          @for (item of related(); track item.id) {
            <li><app-specialty-card [specialty]="item" /></li>
          }
        </ul>
      </section>
    }
  `,
})
export class RelatedSpecialties {
  readonly catalog = input.required<BranchCatalog>();
  readonly specialty = input.required<Specialty>();

  protected readonly related = computed(() => relatedSpecialties(this.catalog(), this.specialty()));
}
