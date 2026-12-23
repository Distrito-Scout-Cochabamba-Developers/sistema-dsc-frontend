import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import type { ModuleCheckDto } from '../../booklet.models';

/** Cotejo de los módulos de un tercer envío: cantidades, requisito del nivel y lista (presentational). */
@Component({
  selector: 'app-module-check-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, DscDatePipe, StatusBadge],
  host: {
    class: 'block rounded-xl border border-border bg-surface p-3 md:p-4',
    '[attr.data-meets-requirement]': 'outcome()',
  },
  templateUrl: './module-check-summary.html',
})
export class ModuleCheckSummary {
  /** Cotejo a mostrar. */
  readonly check = input.required<ModuleCheckDto>();

  /** Muestra la lista de módulos; se oculta si la pantalla ya los lista. */
  readonly showModules = input(true);

  protected readonly outcome = computed(() => String(this.check().meetsRequirement ?? 'unknown'));
}
