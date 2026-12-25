import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProgressBarComponent } from '@shared/components/indicators/progress-bar/progress-bar.component';

import { BadgeFlightService } from '../../services/badge-flight.service';
import { specialtyPath } from '../../services/specialty-urls';
import { PROGRESS_LABELS, type ProgressSummary } from '../../services/specialty-progress.service';
import type { Specialty } from '../../specialty.models';
import { SpecialtyBadge } from '../specialty-badge/specialty-badge';

/** Insignia y nombre de una especialidad que llevan a su ficha (presentational). */
@Component({
  selector: 'app-specialty-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProgressBarComponent, RouterLink, SpecialtyBadge],
  host: { class: 'block h-full' },
  template: `
    <a
      data-testid="specialty-card"
      [routerLink]="path()"
      (click)="depart()"
      class="group flex h-full flex-col items-center gap-3 rounded-xl border border-dsc-border bg-dsc-background px-3 py-4 text-center text-dsc-text no-underline transition-colors hover:border-dsc-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dsc-primary-hover"
    >
      <app-specialty-badge
        #badge
        class="size-24 origin-top transition-[scale] group-active:scale-90 motion-safe:group-hover:animate-badge-swing motion-safe:group-focus-visible:animate-badge-swing md:size-28"
        [specialty]="specialty()"
        decorative
        lazy
      />
      <span
        class="max-w-full text-base leading-snug font-semibold text-balance wrap-break-word underline-offset-4 group-hover:underline"
        >{{ specialty().name }}</span
      >
      @if (started(); as progress) {
        <div
          data-testid="card-progress"
          [attr.data-state]="progress.state"
          class="mt-auto flex w-full flex-col gap-2 text-xs"
        >
          <app-progress-bar
            aria-hidden="true"
            [height]="6"
            [value]="progress.marked"
            [max]="progress.total"
            [color]="progress.state === 'all-marked' ? 'success' : 'primary'"
          />
          <div>
            <p class="m-0 font-semibold">{{ progress.label }}</p>
            <p data-testid="card-progress-count" class="m-0 text-dsc-muted tabular-nums">
              {{ progress.marked }} de {{ progress.total }}
              {{ progress.total === 1 ? 'requisito' : 'requisitos' }}
            </p>
          </div>
        </div>
      }
    </a>
  `,
})
export class SpecialtyCard {
  private readonly flight = inject(BadgeFlightService);
  private readonly badge = viewChild.required('badge', { read: ElementRef<HTMLElement> });

  readonly specialty = input.required<Specialty>();

  /** Avance personal; solo se muestra si hay alguna marca. */
  readonly progress = input<ProgressSummary>();

  protected readonly started = computed(() => {
    const progress = this.progress();
    return progress && progress.state !== 'not-started'
      ? { ...progress, label: PROGRESS_LABELS[progress.state] }
      : undefined;
  });

  protected readonly path = computed(() => specialtyPath(this.specialty()));

  protected depart(): void {
    this.flight.depart(this.specialty(), this.badge().nativeElement);
  }
}
