import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { SpecialtyProgressService } from '../../services/specialty-progress.service';
import type { SpecialtyCategory } from '../../specialty.models';
import { SpecialtyCard } from '../specialty-card/specialty-card';

/** Rejillas de insignias, una por categoría, en el orden recibido y con el progreso personal de cada ficha. */
@Component({
  selector: 'app-specialty-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SpecialtyCard],
  host: { class: 'flex flex-col gap-8' },
  template: `
    @for (group of groups(); track group.id) {
      <section
        data-testid="category-group"
        class="flex flex-col gap-3"
        [attr.aria-labelledby]="'categoria-' + group.id"
      >
        <h2 class="m-0 text-xl font-bold text-balance" [id]="'categoria-' + group.id">
          {{ group.name }}
        </h2>
        <ul
          class="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3 p-0 md:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] md:gap-6"
          role="list"
        >
          @for (specialty of group.specialties; track specialty.id) {
            <li>
              <app-specialty-card [specialty]="specialty" [progress]="progress().get(specialty)" />
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class SpecialtyGallery {
  private readonly specialtyProgress = inject(SpecialtyProgressService);

  readonly groups = input.required<readonly SpecialtyCategory[]>();

  protected readonly progress = computed(
    () =>
      new Map(
        this.groups().flatMap(({ specialties }) =>
          specialties.map((item) => [item, this.specialtyProgress.summary(item)] as const),
        ),
      ),
  );
}
