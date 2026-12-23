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
import {
  StatusBadge,
  type StatusBadgeCode,
} from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import type { BookletKeyDatesDto, DeadlineRulesDto, KeyDateDto } from '../../booklet.models';
import { deadlineRuleTexts } from '../../deadline-rules';

/** Fila de la tabla de fechas clave. */
interface KeyDateRow {
  readonly label: string;
  readonly date: string;
  readonly status: StatusBadgeCode;
  /** Se cumplió, pero después de la fecha. */
  readonly metLate: boolean;
}

type KeyDateCell = TemplateRef<DataTableCellContext<KeyDateRow>>;

function toRow(label: string, { date, status, overdue }: KeyDateDto): KeyDateRow {
  return {
    label,
    date,
    // Una fecha vencida figura como vencida aunque el envío se haya hecho después (69, escenario 5).
    status: overdue ? 'OVERDUE' : status,
    metLate: overdue && status === 'MET',
  };
}

/**
 * Plazos de un cuadernillo (presentational): las reglas en texto antes del primer envío y las
 * fechas clave estimadas con su estado después.
 */
@Component({
  selector: 'app-booklet-key-dates',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTable, DscDatePipe, StatusBadge],
  host: { class: 'block' },
  template: `
    @if (keyDates(); as dates) {
      <div data-testid="key-dates" class="flex flex-col gap-3">
        <p class="m-0 text-sm text-muted">
          Fechas estimadas: son orientativas y no impiden hacer un envío. Inicio estimado:
          <span data-testid="key-dates-start" class="font-semibold text-ink tabular-nums">{{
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
        <p class="m-0 text-sm text-muted">
          Las fechas se calcularán con el primer envío. Mientras tanto, estos son los plazos:
        </p>
        <dl class="m-0 divide-y divide-border rounded-2xl border border-border bg-elevated text-sm">
          @for (rule of ruleTexts(); track rule.id) {
            <div class="gap-4 px-4 py-3 sm:flex" [attr.data-rule]="rule.id">
              <dt class="font-semibold text-ink sm:w-36 sm:shrink-0">{{ rule.title }}</dt>
              <dd class="m-0 mt-0.5 text-muted sm:mt-0">{{ rule.text }}</dd>
            </div>
          }
        </dl>
      </div>
    }

    <ng-template #dateCell let-row>
      <span class="whitespace-nowrap tabular-nums">{{ row.date | dscDate }}</span>
    </ng-template>
    <ng-template #statusCell let-row>
      <app-status-badge [status]="row.status" />
      @if (row.metLate) {
        <span data-testid="met-late" class="mt-1 block text-xs text-muted">Envío hecho después de la fecha</span>
      }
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
          toRow(this.rules().cycles > 1 ? 'Fin del segundo ciclo' : 'Fin del ciclo', dates.cycleEnd),
          toRow('Límite del segundo envío', dates.secondSubmission),
          toRow('Límite del tercer envío', dates.thirdSubmission),
        ]
      : [];
  });

  protected readonly trackRow = (row: KeyDateRow): string => row.label;
}
