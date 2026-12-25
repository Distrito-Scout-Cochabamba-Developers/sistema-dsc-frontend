import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import type { SpecialtyRequirement } from '../../specialty.models';

/**
 * Un requisito: número, título si existe y texto, con la indicación de seguridad resaltada en su
 * lugar y la aclaración de omisiones debajo (presentational).
 */
@Component({
  selector: 'app-requirement-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex gap-2' },
  template: `
    <span class="min-w-5 shrink-0 text-body font-bold text-dsc-dark tabular-nums"
      >{{ position() }}.</span
    >
    <div class="flex min-w-0 flex-col gap-1 text-body text-pretty">
      @if (requirement().title; as title) {
        <h3 data-testid="requirement-title" class="font-semibold">{{ title }}</h3>
      }
      <p data-testid="requirement-text">
        @if (parts(); as part) {
          <span>{{ part.before }}</span
          ><strong
            data-testid="requirement-safety"
            class="rounded-sm bg-warning-bg box-decoration-clone px-1 font-semibold text-warning-ink print:bg-transparent print:px-0"
            >{{ part.safety }}</strong
          ><span>{{ part.after }}</span>
        } @else {
          {{ requirement().text }}
        }
      </p>
      @if (requirement().omissionNote; as note) {
        <p data-testid="requirement-omission" class="text-sm text-dsc-muted">{{ note }}</p>
      }
    </div>
  `,
})
export class RequirementItem {
  readonly requirement = input.required<SpecialtyRequirement>();

  /** Número visible, desde 1. */
  readonly position = input.required<number>();

  /** Texto partido en torno a la indicación de seguridad; `null` si no hay ninguna que resaltar. */
  protected readonly parts = computed(() => {
    const { text, safetyExcerpt } = this.requirement();
    const start = safetyExcerpt ? text.indexOf(safetyExcerpt) : -1;
    if (!safetyExcerpt || start < 0) return null;
    return {
      before: text.slice(0, start),
      safety: safetyExcerpt,
      after: text.slice(start + safetyExcerpt.length),
    };
  });
}
