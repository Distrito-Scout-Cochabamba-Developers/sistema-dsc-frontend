import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Marcador de carga con líneas configurables (presentational).
 *
 * @remarks
 * Se anuncia como `role="status"` con `aria-busy`; las líneas son decorativas.
 * La animación se desactiva con `prefers-reduced-motion`.
 *
 * @example
 * <app-skeleton [lines]="4" label="Cargando sesiones" />
 */
@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div data-testid="skeleton" role="status" aria-busy="true" [attr.aria-label]="label()" class="flex flex-col gap-3">
      @for (line of lineIndexes(); track line; let last = $last) {
        <div
          data-testid="skeleton-line"
          aria-hidden="true"
          class="h-4 animate-pulse rounded-md bg-dsc-muted/20 motion-reduce:animate-none"
          [class.w-full]="!last || lineIndexes().length === 1"
          [class.w-2/3]="last && lineIndexes().length > 1"
        ></div>
      }
    </div>
  `,
})
export class SkeletonComponent {
  /** Número de líneas a pintar (mínimo 1). Por defecto 3. */
  readonly lines = input<number>(3);

  /** Texto accesible que describe qué se está cargando. */
  readonly label = input<string>('Cargando');

  protected readonly lineIndexes = computed(() =>
    Array.from({ length: Math.max(1, Math.floor(this.lines())) }, (_, i) => i),
  );
}
