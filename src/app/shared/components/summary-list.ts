/**
 * Lista resumen clave/valor (presentational, sin lógica de negocio).
 * Vive en `shared`; agnóstica al dominio — cualquier feature con una
 * pantalla de confirmación/resumen puede reusarla.
 */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Un par clave/valor a mostrar en la lista. */
export interface SummaryItem {
  readonly label: string;
  /** Un valor, o varios en líneas aparte. */
  readonly value: string | readonly string[];
}

@Component({
  selector: 'app-summary-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <dl class="flex flex-col gap-3 rounded-xl bg-dsc-surface p-4 text-sm">
      @for (item of items(); track item.label) {
        <div class="flex justify-between gap-3">
          <dt class="text-dsc-muted">{{ item.label }}</dt>
          <dd class="text-right font-semibold text-dsc-text tabular-nums">
            @for (line of linesOf(item); track $index) {
              <span class="block text-balance">{{ line }}</span>
            }
          </dd>
        </div>
      }
      <ng-content />
    </dl>
  `,
})
export class SummaryList {
  /** Pares clave/valor a renderizar en orden. */
  readonly items = input.required<readonly SummaryItem[]>();

  protected linesOf({ value }: SummaryItem): readonly string[] {
    return typeof value === 'string' ? [value] : value;
  }
}
