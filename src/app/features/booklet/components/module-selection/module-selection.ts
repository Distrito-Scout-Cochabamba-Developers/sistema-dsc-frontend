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
  templateUrl: './module-selection.html',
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
