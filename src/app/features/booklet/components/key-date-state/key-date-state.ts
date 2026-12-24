import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import {
  StatusBadge,
  type StatusBadgeCode,
} from '@shared/components/ui-elements/status-badge/status-badge';

import type { KeyDateDto } from '../../booklet.models';

/** Estado de una fecha clave, con aviso si se cumplió fuera de plazo (presentational). */
@Component({
  selector: 'app-key-date-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusBadge],
  host: { class: 'inline-block' },
  template: `
    <app-status-badge [status]="status()" />
    @if (metLate()) {
      <span data-testid="met-late" class="mt-1 block text-xs text-dsc-muted"
        >Envío hecho después de la fecha</span
      >
    }
  `,
})
export class KeyDateState {
  /** Fecha clave cuyo estado se muestra. */
  readonly keyDate = input.required<KeyDateDto>();

  // Una fecha vencida figura como vencida aunque el envío se haya hecho después (69, escenario 5).
  protected readonly status = computed<StatusBadgeCode>(() =>
    this.keyDate().overdue ? 'OVERDUE' : this.keyDate().status,
  );

  protected readonly metLate = computed(
    () => this.keyDate().overdue && this.keyDate().status === 'MET',
  );
}
