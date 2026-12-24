import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  input,
  viewChild,
} from '@angular/core';

import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import type { BookletKeyDatesDto, DeadlineRulesDto, KeyDateDto } from '../../booklet.models';
import { deadlineRuleTexts } from '../../deadline-rules';
import { KeyDateState } from '../key-date-state/key-date-state';

/** Fila de la tabla de fechas clave. */
interface KeyDateRow {
  readonly label: string;
  readonly keyDate: KeyDateDto;
}

type KeyDateCell = TemplateRef<DataTableCellContext<KeyDateRow>>;

/**
 * Plazos de un cuadernillo (presentational): las reglas en texto antes del primer envío y las
 * fechas clave estimadas con su estado después.
 */
@Component({
  selector: 'app-booklet-key-dates',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTable, DscDatePipe, KeyDateState],
  host: { class: 'block' },
  template: `
    @if (keyDates(); as dates) {
      <div data-testid="key-dates" class="flex flex-col gap-3">
        <p class="m-0 text-sm text-dsc-muted">
          Fechas estimadas: son orientativas y no impiden hacer un envío. Inicio estimado:
          <span data-testid="key-dates-start" class="font-semibold text-dsc-text tabular-nums">{{
            dates.startDate | dscDate
          }}</span
          >.
        </p>
        <app-data-table
          caption="Fechas clave del cuadernillo"
          [columns]="columns()"
          [rows]="rows()"
          [trackBy]="trackRow"
        />
      </div>
    } @else {
      <div data-testid="deadline-rules" class="flex flex-col gap-3">
        <p class="m-0 text-sm text-dsc-muted">
          Las fechas se calcularán con el primer envío. Mientras tanto, estos son los plazos:
        </p>
        <dl class="m-0 divide-y divide-dsc-border rounded-2xl border border-dsc-border bg-dsc-background text-sm">
          @for (rule of ruleTexts(); track rule.id) {
            <div class="gap-4 px-4 py-3 sm:flex" [attr.data-rule]="rule.id">
              <dt class="font-semibold text-dsc-text sm:w-36 sm:shrink-0">{{ rule.title }}</dt>
              <dd class="m-0 mt-0.5 text-dsc-muted sm:mt-0">{{ rule.text }}</dd>
            </div>
          }
        </dl>
      </div>
    }

    <ng-template #dateCell let-row>
      <span class="whitespace-nowrap tabular-nums">{{ row.keyDate.date | dscDate }}</span>
    </ng-template>
    <ng-template #statusCell let-row>
      <app-key-date-state [keyDate]="row.keyDate" />
    </ng-template>
  `,
})
export class BookletKeyDates {
  /** Parámetros vigentes de los plazos. */
  readonly rules = input.required<DeadlineRulesDto>();

  /** Fechas calculadas; ausentes hasta el primer envío. */
  readonly keyDates = input<BookletKeyDatesDto | null>();

  private readonly dateCell = viewChild.required<KeyDateCell>('dateCell');
  private readonly statusCell = viewChild.required<KeyDateCell>('statusCell');

  protected readonly ruleTexts = computed(() => deadlineRuleTexts(this.rules()));

  protected readonly columns = computed<readonly DataTableColumn<KeyDateRow>[]>(() => [
    { key: 'label', header: 'Fecha clave' },
    { key: 'date', header: 'Fecha', cell: this.dateCell() },
    { key: 'status', header: 'Estado', cell: this.statusCell() },
  ]);

  protected readonly rows = computed<readonly KeyDateRow[]>(() => {
    const dates = this.keyDates();
    return dates
      ? [
          {
            label: this.rules().cycles > 1 ? 'Fin del último ciclo' : 'Fin del ciclo',
            keyDate: dates.cycleEnd,
          },
          { label: 'Límite del segundo envío', keyDate: dates.secondSubmission },
          { label: 'Límite del tercer envío', keyDate: dates.thirdSubmission },
        ]
      : [];
  });

  protected readonly trackRow = (row: KeyDateRow): string => row.label;
}
