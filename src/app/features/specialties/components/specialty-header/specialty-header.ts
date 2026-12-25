import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  viewChild,
} from '@angular/core';

import { BadgeFlightService } from '../../services/badge-flight.service';
import type { Specialty } from '../../specialty.models';
import { SpecialtyBadge } from '../specialty-badge/specialty-badge';

/** Presentación de la ficha: insignia, nombre, rama, categoría y descripción (presentational). */
@Component({
  selector: 'app-specialty-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SpecialtyBadge],
  host: { class: 'block' },
  template: `
    <header
      class="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:gap-8 sm:text-left print:flex-row print:items-start print:gap-6 print:text-left"
    >
      <app-specialty-badge
        #badge
        class="relative size-36 md:size-44 print:size-32"
        [specialty]="specialty()"
      />
      <div class="flex min-w-0 flex-col gap-4">
        <h1
          class="text-headline-lg font-bold tracking-tight text-balance text-dsc-text md:text-headline-lg-desktop"
        >
          {{ specialty().name }}
        </h1>
        <dl
          class="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm sm:justify-start print:justify-start"
        >
          <div class="flex gap-1.5">
            <dt class="text-dsc-muted">Rama</dt>
            <dd data-testid="specialty-branch" class="font-semibold">{{ branchName() }}</dd>
          </div>
          <div class="flex gap-1.5">
            <dt class="text-dsc-muted">Categoría</dt>
            <dd data-testid="specialty-category" class="font-semibold">{{ categoryName() }}</dd>
          </div>
        </dl>
        <p data-testid="specialty-description" class="max-w-2xl text-left text-body text-pretty">
          {{ specialty().description }}
        </p>
      </div>
    </header>
  `,
})
export class SpecialtyHeader {
  readonly specialty = input.required<Specialty>();
  readonly branchName = input.required<string>();
  readonly categoryName = input.required<string>();

  private readonly badge = viewChild.required('badge', { read: ElementRef<HTMLElement> });

  constructor() {
    const flight = inject(BadgeFlightService);
    afterRenderEffect(() => flight.arrive(this.specialty(), this.badge().nativeElement));
  }
}
