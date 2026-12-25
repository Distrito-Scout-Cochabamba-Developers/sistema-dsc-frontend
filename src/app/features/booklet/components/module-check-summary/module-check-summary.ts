import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { BadgeComponent, type BadgeColor } from '@shared/components/ui-elements/badge/badge.component';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import type { ModuleCheckDto } from '../../booklet.models';

/** Cómo se presenta la lista: visible, plegada junto con el requisito, u oculta si ya se listó. */
export type ModuleListMode = 'visible' | 'collapsed' | 'hidden';

/** Resultado del cotejo listo para pintar. */
interface CheckOutcome {
  readonly code: string;
  readonly label: string;
  readonly color: BadgeColor;
}

function toOutcome(meetsRequirement: boolean | null): CheckOutcome {
  if (meetsRequirement === null) {
    return { code: 'unknown', label: 'Sin requisito configurado', color: 'default' };
  }
  return meetsRequirement
    ? { code: 'true', label: 'Cumple requisito', color: 'success' }
    : { code: 'false', label: 'No cumple requisito', color: 'warning' };
}

/** Cotejo de los módulos de un tercer envío: cantidades, requisito del nivel y lista (presentational). */
@Component({
  selector: 'app-module-check-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, DscDatePipe, NgTemplateOutlet, StatusBadge],
  host: {
    class: 'block rounded-xl border border-dsc-border bg-dsc-surface p-3 md:p-4',
    '[attr.data-meets-requirement]': 'outcome().code',
  },
  template: `
    @let current = check();
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="m-0 text-sm font-semibold text-dsc-text">
        Módulos presentados ({{ current.totalCount }} en total, {{ current.mandatoryCount }}
        {{ current.mandatoryCount === 1 ? 'obligatorio' : 'obligatorios' }})
      </p>
      <app-badge [color]="outcome().color" size="sm">{{ outcome().label }}</app-badge>
    </div>
    @if (modules() === 'collapsed') {
      <details class="mt-2">
        <summary
          class="cursor-pointer py-1 text-xs font-medium text-dsc-primary-hover hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dsc-primary"
        >
          Ver módulos
        </summary>
        <ng-container [ngTemplateOutlet]="detail" />
      </details>
    } @else {
      <ng-container [ngTemplateOutlet]="detail" />
    }
    <ng-template #detail>
      @if (current.requirement; as requirement) {
        <p class="mt-1 mb-0 text-xs text-dsc-muted tabular-nums">
          Requisito del nivel {{ current.levelCode }}: al menos {{ requirement.minMandatory }}
          {{ requirement.minMandatory === 1 ? 'obligatorio' : 'obligatorios' }} y
          {{ requirement.total }} en total (cotejo al
          <span class="whitespace-nowrap">{{ current.asOf | dscDate }}</span>).
        </p>
      }
      @if (modules() !== 'hidden') {
        <ul class="mt-3 mb-0 flex list-none flex-col divide-y divide-dsc-border p-0 text-xs">
          @for (module of current.modules; track module.moduleId) {
            <li data-testid="presented-module" class="flex flex-wrap items-center justify-between gap-2 py-2">
              <span class="min-w-0 font-medium wrap-anywhere text-dsc-text">{{ module.name }}</span>
              <div class="flex items-center gap-2">
                <app-status-badge [status]="module.kind" size="sm" />
                <span class="whitespace-nowrap text-dsc-muted tabular-nums">{{ module.approvalDate | dscDate }}</span>
              </div>
            </li>
          } @empty {
            <li class="text-dsc-muted">No se presentaron módulos en este envío.</li>
          }
        </ul>
      }
    </ng-template>
  `,
})
export class ModuleCheckSummary {
  /** Cotejo a mostrar. */
  readonly check = input.required<ModuleCheckDto>();

  /** Presentación de la lista de módulos. */
  readonly modules = input<ModuleListMode>('visible');

  protected readonly outcome = computed(() => toOutcome(this.check().meetsRequirement));
}
