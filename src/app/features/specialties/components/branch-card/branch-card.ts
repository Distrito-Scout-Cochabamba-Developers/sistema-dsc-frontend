import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { branchPath, emblemUrl } from '../../services/specialty-urls';
import type { SpecialtyBranch } from '../../specialty.models';
import { BRANCH_THEME } from '../branch-theme';

/** Tarjeta que lleva a la galería de una rama: emblema, nombre y cantidad de fichas (presentational). */
@Component({
  selector: 'app-branch-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  host: { class: 'block h-full' },
  template: `
    <a
      data-testid="branch-card"
      [routerLink]="path()"
      class="group flex h-full items-center gap-5 rounded-2xl p-6 no-underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-dsc-primary-hover sm:flex-col sm:justify-center sm:py-10 sm:text-center"
      [class]="theme()"
    >
      <img
        class="size-28 shrink-0 origin-top object-contain motion-safe:group-hover:animate-badge-swing motion-safe:group-focus-visible:animate-badge-swing sm:size-44"
        [src]="emblem()"
        alt=""
      />
      <span class="flex min-w-0 flex-col gap-1">
        <span
          data-testid="branch-name"
          class="text-2xl font-bold tracking-tight decoration-2 underline-offset-4 group-hover:underline md:text-3xl"
          >{{ branch().name }}</span
        >
        <span data-testid="branch-count" class="text-body">
          {{ count() }} {{ count() === 1 ? 'especialidad' : 'especialidades' }}
        </span>
      </span>
    </a>
  `,
})
export class BranchCard {
  readonly branch = input.required<SpecialtyBranch>();

  /** Fichas publicadas en la rama. */
  readonly count = input.required<number>();

  protected readonly path = computed(() => branchPath(this.branch()));
  protected readonly theme = computed(() => BRANCH_THEME[this.branch().code]);
  protected readonly emblem = computed(() => emblemUrl(this.branch()));
}
