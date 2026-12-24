import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Mensaje al tener todos los requisitos marcados: felicita e invita a revisarlos con el dirigente,
 * sin dar por obtenida la insignia (presentational).
 */
@Component({
  selector: 'app-completion-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section
      data-testid="completion-message"
      class="flex items-start gap-4 rounded-xl border border-dsc-primary/30 bg-dsc-soft p-5 text-dsc-navy"
      aria-labelledby="todos-marcados"
    >
      <span class="relative flex size-12 shrink-0 items-center justify-center" aria-hidden="true">
        @if (celebrate()) {
          @for (angle of burstAngles; track angle) {
            <span
              data-testid="completion-burst"
              class="absolute hidden h-2.5 w-1.5 rounded-full opacity-0 odd:bg-dsc-primary even:bg-dsc-secondary motion-safe:block motion-safe:animate-celebrate-burst"
              [style.--angle]="angle + 'deg'"
            ></span>
          }
        }
        <span
          class="flex size-12 items-center justify-center rounded-full bg-dsc-secondary"
          [class.motion-safe:animate-celebrate-pop]="celebrate()"
        >
          <svg
            viewBox="0 0 24 24"
            class="size-7"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M5 13l4.5 4.5L19 7.5" />
          </svg>
        </span>
      </span>
      <div class="min-w-0">
        <h2 id="todos-marcados" class="text-lg font-bold">¡Marcaste todos los requisitos!</h2>
        <p class="mt-1 text-body text-pretty">
          Conversa con tu dirigente y revisen juntos lo que hiciste. Tus marcas te ayudan a
          recordar; la insignia se obtiene después de esa revisión.
        </p>
      </div>
    </section>
  `,
})
export class CompletionMessage {
  /** Anima la aparición: solo cuando el beneficiario acaba de poner la última marca. */
  readonly celebrate = input(false);

  protected readonly burstAngles = [0, 45, 90, 135, 180, 225, 270, 315];
}
