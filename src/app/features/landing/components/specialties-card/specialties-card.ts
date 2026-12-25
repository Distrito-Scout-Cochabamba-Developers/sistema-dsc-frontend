import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight } from '@ng-icons/lucide';

/**
 * Acceso de la portada al catálogo de especialidades (presentational).
 *
 * @remarks
 * Se ordena según el ancho de su contenedor, no el de la pantalla: apilado en una columna estrecha.
 */
@Component({
  selector: 'app-specialties-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, RouterLink],
  providers: [provideIcons({ lucideArrowRight })],
  host: { class: '@container block' },
  template: `
    @if (compact()) {
      <a
        data-testid="home-specialties"
        routerLink="/especialidades"
        class="group flex min-h-11 items-center gap-3 rounded-lg text-dsc-text no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-dsc-primary"
      >
        <span class="flex overflow-hidden rounded-lg" aria-hidden="true">
          <span class="flex size-10 items-center justify-center bg-dsc-secondary">
            <img class="size-7 object-contain" src="/assets/ramas/lobatos.svg" alt="" />
          </span>
          <span class="flex size-10 items-center justify-center bg-branch-scouts">
            <img class="size-7 object-contain" src="/assets/ramas/exploradores.svg" alt="" />
          </span>
        </span>
        <span class="flex-1 text-sm font-semibold underline-offset-4 group-hover:underline"
          >Especialidades</span
        >
        <ng-icon
          name="lucideArrowRight"
          size="18"
          class="shrink-0 text-dsc-primary-hover"
          aria-hidden="true"
        />
      </a>
    } @else {
      <a
        data-testid="home-specialties"
        routerLink="/especialidades"
        class="group grid overflow-hidden rounded-3xl border border-dsc-border bg-dsc-background text-dsc-text no-underline transition-colors hover:border-dsc-primary focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-dsc-primary-hover @2xl:grid-cols-2"
      >
        <span class="grid grid-cols-2" aria-hidden="true">
          <span class="flex items-center justify-center bg-dsc-secondary p-5 @2xl:py-8">
            <img class="size-24 object-contain @2xl:size-36" src="/assets/ramas/lobatos.svg" alt="" />
          </span>
          <span class="flex items-center justify-center bg-branch-scouts p-5 @2xl:py-8">
            <img
              class="size-24 object-contain @2xl:size-36"
              src="/assets/ramas/exploradores.svg"
              alt=""
            />
          </span>
        </span>
        <span class="flex items-center justify-between gap-4 p-6 @2xl:p-10">
          <span class="flex min-w-0 flex-col gap-1">
            <span
              class="text-2xl font-bold tracking-tight decoration-2 underline-offset-4 group-hover:underline @2xl:text-3xl"
              >Especialidades</span
            >
            <span class="text-body text-dsc-muted"
              >Elige tu rama y descubre qué necesitas para ganar cada insignia.</span
            >
          </span>
          <ng-icon
            name="lucideArrowRight"
            size="28"
            class="shrink-0 text-dsc-primary-hover"
            aria-hidden="true"
          />
        </span>
      </a>
    }
  `,
})
export class SpecialtiesCard {
  /** Enlace en una fila, para cuando acompaña a contenido más importante. */
  readonly compact = input(false);
}
