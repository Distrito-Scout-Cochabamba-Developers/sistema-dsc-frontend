import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import type { SpecialtyRequirement } from '../../specialty.models';
import { RequirementItem } from '../requirement-item/requirement-item';
import { RequirementMark } from '../requirement-mark/requirement-mark';

/** Marca personal puesta o quitada en un requisito. */
export interface RequirementMarkChange {
  readonly requirementId: string;
  readonly marked: boolean;
  /** Casilla que se tocó. */
  readonly source: Element;
}

/**
 * Requisitos de la ficha en el orden del manual, con su total calculado y su casilla
 * (presentational). El contenido proyectado queda entre el título y la lista.
 */
@Component({
  selector: 'app-requirement-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RequirementItem, RequirementMark],
  host: { class: 'block' },
  template: `
    <section class="flex flex-col gap-3 print:block" aria-labelledby="requisitos">
      <div
        class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 print:break-after-avoid"
      >
        <h2 id="requisitos" class="text-xl font-bold">Qué tienes que hacer</h2>
        <p data-testid="requirement-count" class="text-sm text-dsc-muted">
          {{ requirements().length }} {{ requirements().length === 1 ? 'requisito' : 'requisitos' }}
        </p>
      </div>
      <ng-content />
      <!-- role: Safari quita la semántica de lista cuando no hay viñetas. -->
      <ol
        role="list"
        class="m-0 list-none divide-y divide-dsc-border overflow-hidden rounded-xl border border-dsc-border bg-dsc-background p-0 print:overflow-visible print:rounded-none print:border-0"
      >
        @for (requirement of requirements(); track requirement.id) {
          <li
            #row
            data-testid="requirement"
            class="relative flex gap-3 px-4 py-4 transition-colors has-checked:bg-dsc-soft has-focus-visible:ring-2 has-focus-visible:ring-dsc-primary has-focus-visible:ring-inset md:gap-4 md:px-5 print:break-inside-avoid print:px-0 print:py-2.5 print:transition-none print:has-checked:bg-transparent"
          >
            <app-requirement-mark
              [marked]="markedIds().has(requirement.id)"
              [labelledBy]="'requisito-' + requirement.id"
              (markedChange)="
                markChange.emit({
                  requirementId: requirement.id,
                  marked: $event,
                  source: row.firstElementChild!,
                })
              "
            />
            <app-requirement-item
              class="min-w-0 flex-1"
              [id]="'requisito-' + requirement.id"
              [requirement]="requirement"
              [position]="$index + 1"
            />
          </li>
        }
      </ol>
    </section>
  `,
})
export class RequirementList {
  readonly requirements = input.required<readonly SpecialtyRequirement[]>();
  readonly markedIds = input.required<ReadonlySet<string>>();
  readonly markChange = output<RequirementMarkChange>();
}
