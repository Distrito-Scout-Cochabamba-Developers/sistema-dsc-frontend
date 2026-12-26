import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';

/** Aviso de que los datos a la vista pueden estar desactualizados, con reintento (presentational). */
@Component({
  selector: 'app-outdated-notice',
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div
      data-testid="outdated-notice"
      class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-warning-bg px-4 py-2 text-sm text-warning-ink"
    >
      <p role="status" class="m-0 min-w-0">
        {{
          busy()
            ? 'Actualizando…'
            : 'No se pudieron actualizar los datos. Pueden estar desactualizados.'
        }}
      </p>
      <app-button
        data-testid="outdated-retry"
        class="[&_button]:min-h-11"
        variant="outline"
        size="sm"
        (clicked)="retry.emit()"
        >Reintentar</app-button
      >
    </div>
  `,
})
export class OutdatedNotice {
  /** Hay una actualización en curso. */
  readonly busy = input(false);

  /** La persona pide actualizar los datos. */
  readonly retry = output<void>();
}
