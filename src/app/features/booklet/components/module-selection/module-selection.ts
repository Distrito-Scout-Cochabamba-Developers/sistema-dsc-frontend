import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { CheckboxComponent } from '@shared/components/form-controls/checkbox/checkbox.component';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import type { ModuleCheckDto, TrainingModuleKind } from '../../booklet.models';
import { checkSelection } from '../../module-check';
import { ModuleCheckSummary } from '../module-check-summary/module-check-summary';

/** Cambio en la selección de un módulo presentable. */
export interface ModuleToggle {
  readonly moduleId: number;
  readonly selected: boolean;
}

const KIND_LABELS: Readonly<Record<TrainingModuleKind, string>> = {
  MANDATORY: 'Obligatorio',
  VOLUNTARY: 'Voluntario',
};

/** Selección de los módulos presentables con el cotejo de lo elegido (presentational). */
@Component({
  selector: 'app-module-selection',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CheckboxComponent, DscDatePipe, ModuleCheckSummary],
  host: { class: 'flex flex-col gap-3' },
  template: `
    @if (presentable().modules.length > 0) {
      <p class="m-0 text-sm text-dsc-muted">
        Módulos presentables de {{ leaderName() }} al
        <span class="whitespace-nowrap tabular-nums">{{ presentable().asOf | dscDate }}</span
        >. Desmarca los que no quieras presentar en este envío.
      </p>
      <ul class="m-0 flex list-none flex-col divide-y divide-dsc-border p-0">
        @for (module of presentable().modules; track module.moduleId) {
          <li [attr.data-module-id]="module.moduleId" class="py-3">
            <app-checkbox
              [label]="module.name"
              [description]="
                kindLabels[module.kind] + ', aprobado el ' + (module.approvalDate | dscDate)
              "
              [checked]="selectedIds().has(module.moduleId)"
              [disabled]="disabled()"
              (checkedChange)="toggled.emit({ moduleId: module.moduleId, selected: $event })"
            />
          </li>
        }
      </ul>
    } @else {
      <p data-testid="no-presentable-modules" class="m-0 text-sm text-dsc-muted">
        {{ leaderName() }} no tiene módulos presentables para este nivel. Puedes hacer el envío sin
        módulos.
      </p>
    }

    <div role="status" class="flex flex-col gap-3">
      <app-module-check-summary
        data-testid="module-selection-result"
        [check]="result()"
        modules="hidden"
      />
      @if (result().meetsRequirement === false) {
        <p
          data-testid="module-selection-warning"
          class="m-0 rounded-lg bg-warning-bg px-4 py-3 text-sm text-warning-ink"
        >
          No se alcanza la cantidad de módulos que corresponde al nivel. Puedes enviar igual: el revisor
          verá este aviso.
        </p>
      } @else if (result().meetsRequirement === null) {
        <p data-testid="requirement-not-configured" class="m-0 text-sm text-dsc-muted">
          El nivel no tiene un requisito de módulos configurado, así que no se puede saber si se cumple.
          Puedes enviar igual.
        </p>
      }
    </div>
  `,
})
export class ModuleSelection {
  /** Cotejo de la API con todos los módulos presentables. */
  readonly presentable = input.required<ModuleCheckDto>();

  /** Módulos elegidos. */
  readonly selectedIds = input.required<ReadonlySet<number>>();

  /** Dirigente en vías de aprobación al que pertenecen los módulos. */
  readonly leaderName = input.required<string>();

  /** Impide cambiar la selección. */
  readonly disabled = input(false);

  /** El asesor marcó o desmarcó un módulo. */
  readonly toggled = output<ModuleToggle>();

  protected readonly kindLabels = KIND_LABELS;
  protected readonly result = computed(() =>
    checkSelection(this.presentable(), this.selectedIds()),
  );
}
