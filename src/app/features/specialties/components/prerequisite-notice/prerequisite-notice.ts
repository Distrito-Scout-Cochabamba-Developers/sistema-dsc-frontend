import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { specialtyPath } from '../../services/specialty-catalog.service';
import type { Specialty } from '../../specialty.models';
import { SpecialtyBadge } from '../specialty-badge/specialty-badge';

/**
 * Aviso con las especialidades que se deben obtener antes que la consultada (presentational).
 *
 * @remarks
 * Solo informa: no bloquea la lectura ni depende de las marcas. Mostrarlo si hay alguna.
 */
@Component({
  selector: 'app-prerequisite-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SpecialtyBadge],
  host: { class: 'block' },
  template: `
    <section
      data-testid="prerequisite-notice"
      class="flex flex-col gap-4 rounded-xl border border-dsc-primary/30 bg-dsc-soft p-5 text-dsc-navy"
      aria-labelledby="prerrequisitos"
    >
      <div>
        <h2 id="prerrequisitos" class="text-lg font-bold">
          {{
            prerequisites().length === 1
              ? 'Primero obtén esta especialidad'
              : 'Primero obtén estas especialidades'
          }}
        </h2>
        <p class="mt-1 text-body">Es uno de los requisitos. Puedes leer los demás ahora.</p>
      </div>
      <ul class="m-0 flex list-none flex-col gap-3 p-0">
        @for (specialty of prerequisites(); track specialty.id) {
          <li>
            <a
              data-testid="prerequisite-link"
              [routerLink]="path(specialty)"
              class="group flex scroll-mt-[calc(var(--header-height)+4.25rem)] items-center gap-4 rounded-xl border border-dsc-border bg-dsc-background px-4 py-3 text-dsc-text no-underline transition-colors hover:border-dsc-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dsc-primary-hover"
            >
              <app-specialty-badge class="size-16" [specialty]="specialty" decorative />
              <span
                class="min-w-0 flex-1 text-base font-semibold wrap-break-word underline-offset-4 group-hover:underline"
                >{{ specialty.name }}</span
              >
              <svg
                class="size-5 shrink-0 text-dsc-primary-hover print:hidden"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </a>
          </li>
        }
      </ul>
    </section>
  `,
})
export class PrerequisiteNotice {
  readonly prerequisites = input.required<readonly Specialty[]>();

  protected readonly path = specialtyPath;
}
