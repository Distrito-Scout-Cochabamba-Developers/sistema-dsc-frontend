import { ChangeDetectionStrategy, Component, ElementRef, input, viewChild } from '@angular/core';

import { ProgressBarComponent } from '@shared/components/indicators/progress-bar/progress-bar.component';

import type { ProgressSummary as Summary } from '../../services/specialty-progress.service';
import type { Specialty } from '../../specialty.models';
import { BadgeSeam } from '../badge-seam/badge-seam';

/** Insignia que se cose, contador «X de Y», barra y aviso de marcas temporales; sigue a la vista al bajar (presentational). */
@Component({
  selector: 'app-progress-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeSeam, ProgressBarComponent],
  host: { class: 'sticky top-(--header-height) z-10 -mx-1 block bg-dsc-surface px-1 py-2' },
  template: `
    <div class="flex items-center gap-3">
      <app-badge-seam class="size-14 shrink-0" [specialty]="specialty()" [summary]="summary()" />
      <div class="min-w-0 flex-1">
        <p
          #counter
          role="status"
          tabindex="-1"
          data-testid="progress-count"
          class="mb-2 text-sm font-semibold tabular-nums outline-none"
        >
          {{ summary().marked }} de {{ summary().total }}
          {{ summary().total === 1 ? 'requisito marcado' : 'requisitos marcados' }}
        </p>
        <app-progress-bar
          aria-hidden="true"
          class="block"
          [value]="summary().marked"
          [max]="summary().total"
          [color]="summary().state === 'all-marked' ? 'success' : 'primary'"
        />
      </div>
    </div>
    <div role="status">
      @if (temporary()) {
        <p
          data-testid="progress-temporary"
          class="mt-2 rounded-lg bg-warning-bg px-3 py-2 text-sm text-warning-ink"
        >
          No podemos guardar tu progreso en este navegador. Tus marcas se perderán al recargar o
          cerrar esta página.
        </p>
      }
    </div>
  `,
})
export class ProgressSummary {
  readonly specialty = input.required<Specialty>();
  readonly summary = input.required<Summary>();

  /** Las marcas no se pueden guardar. */
  readonly temporary = input.required<boolean>();

  private readonly counter = viewChild.required<ElementRef<HTMLElement>>('counter');

  private readonly seam = viewChild.required(BadgeSeam);

  /** Cose la puntada del requisito recién marcado. */
  sew(source: Element): void {
    this.seam().sew(source);
  }

  /** Lleva el foco al contador. */
  focus(): void {
    this.counter().nativeElement.focus({ preventScroll: true });
  }
}
