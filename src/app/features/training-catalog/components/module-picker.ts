import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';
import { matchesSearch } from '@shared/utils/matches-search';

/** Elige un módulo del catálogo buscándolo por nombre, con ratón o teclado. */
@Component({
  selector: 'app-module-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, TextFieldComponent],
  templateUrl: './module-picker.html',
  host: { class: 'block', '(focusout)': 'onFocusOut($event)' },
})
export class ModulePicker {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** Catálogo de módulos. */
  readonly modules = input.required<readonly TrainingModuleApiDto[]>();

  /** Módulo elegido. */
  readonly value = model<TrainingModuleApiDto | null>(null);

  /** Error mostrado bajo el campo. */
  readonly errorMessage = input('');

  /** Deshabilita la elección. */
  readonly disabled = input(false);

  protected readonly query = signal('');
  protected readonly opened = signal(false);
  protected readonly matches = computed(() =>
    this.modules().filter((module) => matchesSearch(module.name, this.query())),
  );

  protected lineCodes(module: TrainingModuleApiDto): string {
    return module.trainingLines.map((line) => line.code).join(', ');
  }

  protected onQuery(query: string): void {
    this.query.set(query);
    this.opened.set(true);
  }

  protected choose(module: TrainingModuleApiDto): void {
    this.opened.set(false);
    this.query.set('');
    this.value.set(module);
    this.focusNext('button');
  }

  protected clear(): void {
    this.value.set(null);
    this.opened.set(true);
    this.focusNext('input');
  }

  protected onSearchKeydown(event: KeyboardEvent): void {
    const first = this.matches()[0];
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.opened.set(true);
      this.focusNext('[role="option"]');
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (this.opened() && first && this.query().trim()) {
        this.choose(first);
      } else {
        this.opened.set(true);
      }
    } else if (event.key === 'Escape' && this.opened()) {
      event.preventDefault();
      this.opened.set(false);
    }
  }

  protected onOptionKeydown(event: KeyboardEvent): void {
    const option = event.currentTarget as HTMLElement;
    const sibling =
      event.key === 'ArrowDown'
        ? option.nextElementSibling
        : event.key === 'ArrowUp'
          ? option.previousElementSibling
          : null;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (sibling) {
        (sibling as HTMLElement).focus();
      } else if (event.key === 'ArrowUp') {
        this.focusNext('input');
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.opened.set(false);
      this.focusNext('input');
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.opened.set(false);
    }
  }

  private focusNext(selector: string): void {
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus(),
      { injector: this.injector },
    );
  }
}
