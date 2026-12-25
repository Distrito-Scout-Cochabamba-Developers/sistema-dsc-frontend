import { ChangeDetectionStrategy, Component, input, output, viewChild } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';

import { PROGRESS_LABELS, type StartedState } from '../../services/specialty-progress.service';

/** Selector de un estado del progreso personal o de todos (presentational). */
@Component({
  selector: 'app-progress-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  host: { class: 'block' },
  template: `
    <div
      role="group"
      aria-labelledby="filtro-progreso"
      class="flex flex-col gap-2 md:flex-row md:items-center md:gap-3"
    >
      <span id="filtro-progreso" class="text-sm font-medium">Tu progreso</span>
      <div class="flex flex-wrap gap-1.5 md:gap-2">
        <app-button
          #all
          data-testid="progress-all"
          [variant]="selected() === null ? 'solid' : 'outline'"
          [ariaPressed]="selected() === null"
          (clicked)="selectedChange.emit(null)"
        >
          Todas
        </app-button>
        @for (state of states; track state) {
          <app-button
            [attr.data-testid]="'progress-' + state"
            [variant]="selected() === state ? 'solid' : 'outline'"
            [ariaPressed]="selected() === state"
            (clicked)="selectedChange.emit(state)"
          >
            {{ labels[state] }}
          </app-button>
        }
      </div>
    </div>
  `,
})
export class ProgressFilter {
  protected readonly labels = PROGRESS_LABELS;
  protected readonly states: readonly StartedState[] = ['in-progress', 'all-marked'];

  /** Estado elegido; `null` significa todas. */
  readonly selected = input.required<StartedState | null>();

  readonly selectedChange = output<StartedState | null>();

  private readonly all = viewChild.required<ButtonComponent>('all');

  /** Lleva el foco a «Todas». */
  focusAll(): void {
    this.all().focus();
  }
}
