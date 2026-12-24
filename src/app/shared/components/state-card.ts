import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Variante semántica de {@link StateCard}.
 *
 * - `danger`: error o aviso bloqueante (se anuncia con `role="alert"`).
 * - `info`: información neutra (se anuncia con `role="status"`).
 * - `success`: confirmación de una operación (se anuncia con `role="status"`).
 */
export type StateCardVariant = 'danger' | 'info' | 'success';

const VARIANT_CLASSES: Record<StateCardVariant, string> = {
  danger: 'border-dsc-danger/30 bg-danger-soft text-dsc-danger',
  info: 'border-dsc-primary/30 bg-dsc-soft text-dsc-navy',
  success: 'border-dsc-success/30 bg-emerald-50 text-dsc-success',
};

/**
 * Tarjeta genérica de estado (error, información o éxito) con CTA opcional (presentational).
 * Vive en `shared`; agnóstica al dominio — cualquier feature puede usarla
 * para pantallas de "enlace inválido", "no encontrado", "lista guardada", etc.
 */
@Component({
  selector: 'app-state-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  host: { class: 'block' },
  template: `
    <section
      data-testid="state-card"
      [attr.data-variant]="variant()"
      [attr.role]="role()"
      [class]="sectionClasses()"
    >
      <h1 data-testid="state-card-title" class="text-xl font-bold">{{ title() }}</h1>
      <p class="mt-2 text-sm"><ng-content /></p>
      @if (ctaLabel(); as label) {
        <a
          data-testid="state-card-cta"
          [routerLink]="ctaLink()"
          class="mt-4 inline-block text-sm font-semibold text-dsc-primary-hover no-underline"
        >
          {{ label }}
        </a>
      }
    </section>
  `,
})
export class StateCard {
  /** Título de la tarjeta. */
  readonly title = input.required<string>();

  /** Variante semántica; por defecto `danger` para conservar los usos de error existentes. */
  readonly variant = input<StateCardVariant>('danger');

  /** Etiqueta del CTA; si se omite, no se muestra el enlace. */
  readonly ctaLabel = input<string>();

  /** Ruta destino del CTA. */
  readonly ctaLink = input<string>('/');

  protected readonly role = computed(() => (this.variant() === 'danger' ? 'alert' : 'status'));

  protected readonly sectionClasses = computed(
    () => `block rounded-2xl border p-6 ${VARIANT_CLASSES[this.variant()]}`,
  );
}
