import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { SpecialtyRequirement } from '../../specialty.models';
import { RequirementItem } from '../requirement-item/requirement-item';

/** Requisitos de la ficha en el orden del manual, con su total calculado (presentational). */
@Component({
  selector: 'app-requirement-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RequirementItem],
  host: { class: 'block' },
  template: `
    <section class="flex flex-col gap-3" aria-labelledby="requisitos">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="requisitos" class="text-xl font-bold">Qué tienes que hacer</h2>
        <p data-testid="requirement-count" class="text-sm text-dsc-muted">
          {{ requirements().length }} {{ requirements().length === 1 ? 'requisito' : 'requisitos' }}
        </p>
      </div>
      <!-- role: Safari quita la semántica de lista cuando no hay viñetas. -->
      <ol
        role="list"
        class="m-0 list-none divide-y divide-dsc-border rounded-xl border border-dsc-border bg-dsc-background p-0"
      >
        @for (requirement of requirements(); track requirement.id) {
          <li data-testid="requirement" class="px-4 py-4 md:px-5">
            <app-requirement-item [requirement]="requirement" [position]="$index + 1" />
          </li>
        }
      </ol>
    </section>
  `,
})
export class RequirementList {
  readonly requirements = input.required<readonly SpecialtyRequirement[]>();
}
