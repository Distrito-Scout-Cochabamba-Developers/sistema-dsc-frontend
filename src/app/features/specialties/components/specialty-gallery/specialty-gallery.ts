import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { Specialty } from '../../specialty.models';
import { SpecialtyCard } from '../specialty-card/specialty-card';

/** Rejilla de insignias en el orden recibido (presentational). */
@Component({
  selector: 'app-specialty-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SpecialtyCard],
  host: { class: 'block' },
  template: `
    <ul
      class="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3 p-0 md:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] md:gap-6"
      role="list"
    >
      @for (specialty of specialties(); track specialty.id) {
        <li><app-specialty-card [specialty]="specialty" /></li>
      }
    </ul>
  `,
})
export class SpecialtyGallery {
  readonly specialties = input.required<readonly Specialty[]>();
}
