import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import {
  StepperComponent,
  type StepperOrientation,
  type StepperStep,
} from '@shared/components/indicators/stepper/stepper.component';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';

/** Estado de un envío mostrado en {@link SubmissionStepper}. */
export type SubmissionStepStatus = 'PENDING' | 'UNDER_REVIEW' | 'OBSERVED' | 'APPROVED';

/** Resumen de un envío recibido por {@link SubmissionStepper}. */
export interface SubmissionStepInput {
  /** Número del envío: 1 (primer), 2 (segundo) o 3 (tercer envío). */
  readonly number: number;
  /** Estado actual del envío según el contrato. */
  readonly status: SubmissionStepStatus;
  /** Versión actual del envío (1 inicial, 2+ en reenvíos). */
  readonly version?: number | null;
}

interface ResolvedSubmissionStep {
  readonly number: 1 | 2 | 3;
  readonly title: string;
  readonly status: SubmissionStepStatus | 'NOT_SUBMITTED';
  readonly version: number | null;
}

const SUBMISSION_SLOTS: readonly { readonly number: 1 | 2 | 3; readonly title: string }[] = [
  { number: 1, title: 'Primer envío' },
  { number: 2, title: 'Segundo envío' },
  { number: 3, title: 'Tercer envío' },
];

/**
 * Indica si un envío ya no espera nada más. El primero nunca se reenvía: su revisión termina en
 * `OBSERVED`; el segundo y el tercero se reenvían hasta quedar `APPROVED`.
 */
function isStepCompleted({ number, status }: ResolvedSubmissionStep): boolean {
  return status === 'APPROVED' || (number === 1 && status === 'OBSERVED');
}

/**
 * Indicador de avance de los tres envíos de un cuadernillo (Primer, Segundo y Tercer envío),
 * construido sobre {@link StepperComponent} y {@link StatusBadge} (presentational).
 *
 * @remarks
 * Si `submissions` incluye varias versiones del mismo número de envío, muestra el estado y la
 * versión más reciente. Los envíos aún no realizados se muestran como `PENDING`; con `closed`, como
 * `NOT_SUBMITTED` y sin paso actual, porque el cuadernillo ya no espera ninguno.
 *
 * @example
 * <app-submission-stepper [submissions]="booklet().submissions" />
 */
@Component({
  selector: 'app-submission-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepperComponent, StatusBadge],
  host: { class: 'block' },
  template: `
    <app-stepper
      [steps]="stepperSteps()"
      [activeStep]="activeStep()"
      [orientation]="orientation()"
      [stepContent]="stepDetails"
    />

    <ng-template #stepDetails let-index="index">
      @if (resolvedSteps()[index]; as step) {
        <div
          data-testid="submission-step"
          [attr.data-submission-number]="step.number"
          [attr.data-status]="step.status"
          class="flex flex-col gap-1"
          [class.items-center]="orientation() === 'horizontal'"
          [class.items-start]="orientation() === 'vertical'"
        >
          <app-status-badge [status]="step.status" size="sm" />
          @if (step.version !== null) {
            <span
              data-testid="submission-step-version"
              [attr.data-version]="step.version"
              class="text-xs text-dsc-muted tabular-nums"
            >
              Versión {{ step.version }}
            </span>
          }
        </div>
      }
    </ng-template>
  `,
})
export class SubmissionStepper {
  /** Envíos del cuadernillo con número, estado y versión opcional. */
  readonly submissions = input<readonly SubmissionStepInput[]>([]);

  /** El cuadernillo está cerrado. */
  readonly closed = input(false);

  /** Orientación del stepper; por defecto horizontal (apilado en móvil). */
  readonly orientation = input<StepperOrientation>('horizontal');

  protected readonly resolvedSteps = computed<readonly ResolvedSubmissionStep[]>(() => {
    const latestByNumber = new Map<number, SubmissionStepInput>();
    for (const item of this.submissions()) {
      const current = latestByNumber.get(item.number);
      const currentVersion = current?.version ?? 0;
      const candidateVersion = item.version ?? 0;
      if (!current || candidateVersion >= currentVersion) {
        latestByNumber.set(item.number, item);
      }
    }

    return SUBMISSION_SLOTS.map(({ number, title }) => {
      const match = latestByNumber.get(number);
      const version =
        match?.version !== undefined && match.version !== null && match.version > 0
          ? match.version
          : null;
      return {
        number,
        title,
        status: match?.status ?? (this.closed() ? 'NOT_SUBMITTED' : 'PENDING'),
        version,
      };
    });
  });

  protected readonly stepperSteps = computed<StepperStep[]>(() =>
    this.resolvedSteps().map((step) => ({
      title: step.title,
      completed: isStepCompleted(step),
    })),
  );

  protected readonly activeStep = computed<number | null>(() => {
    if (this.closed()) {
      return null;
    }
    const nextIndex = this.resolvedSteps().findIndex((step) => !isStepCompleted(step));
    return nextIndex === -1 ? SUBMISSION_SLOTS.length - 1 : nextIndex;
  });
}
