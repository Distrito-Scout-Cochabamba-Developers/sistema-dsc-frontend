import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';

import type { RequirementsUpdate } from '../../services/specialty-progress.service';

/**
 * Aviso de que los requisitos cambiaron desde las últimas marcas; sigue visible hasta que el
 * visitante lo da por leído (presentational).
 */
@Component({
  selector: 'app-requirements-update-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  host: { class: 'block' },
  template: `
    <section
      data-testid="requirements-update"
      class="flex flex-col items-start gap-3 rounded-xl bg-warning-bg px-4 py-4 text-warning-ink md:px-5"
      aria-labelledby="requisitos-actualizados"
    >
      <div class="flex flex-col gap-1">
        <h2 id="requisitos-actualizados" class="text-body font-bold">
          Los requisitos de esta especialidad cambiaron
        </h2>
        <p class="text-sm">Conservamos tus marcas en los requisitos que siguen vigentes.</p>
        <ul class="m-0 list-disc pl-5 text-sm">
          @if (update().added; as added) {
            <li data-testid="requirements-added">
              {{ added }}
              {{ added === 1 ? 'requisito nuevo' : 'requisitos nuevos' }}
            </li>
          }
          @if (update().removed; as removed) {
            <li data-testid="requirements-removed">
              {{ removed }}
              {{ removed === 1 ? 'requisito que ya no se pide' : 'requisitos que ya no se piden' }}
            </li>
          }
        </ul>
      </div>
      <app-button
        data-testid="requirements-update-dismiss"
        variant="outline"
        (clicked)="dismissed.emit()"
        >Entendido</app-button
      >
    </section>
  `,
})
export class RequirementsUpdateNotice {
  readonly update = input.required<RequirementsUpdate>();

  /** El visitante leyó el aviso. */
  readonly dismissed = output<void>();
}
