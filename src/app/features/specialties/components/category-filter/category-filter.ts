import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  input,
  output,
  viewChild,
} from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';

import type { SpecialtyCategory, SpecialtyCategoryId } from '../../specialty.models';

/**
 * Selector de una categoría o de todas (presentational).
 *
 * @remarks
 * En móvil es una tira que se desplaza sola, sin mover la página, y mantiene a la vista la elegida.
 */
@Component({
  selector: 'app-category-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  host: { class: 'block' },
  template: `
    <div
      #strip
      role="group"
      aria-label="Categorías"
      class="relative -mx-4 flex gap-2 overflow-x-auto px-4 py-1 whitespace-nowrap md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
      (focusin)="revealFocused($event)"
    >
      <app-button
        data-testid="category-all"
        class="shrink-0"
        size="lg"
        [variant]="selected() === null ? 'solid' : 'outline'"
        [ariaPressed]="selected() === null"
        (clicked)="selectedChange.emit(null)"
      >
        Todas
      </app-button>
      @for (category of categories(); track category.id) {
        <app-button
          data-testid="category-option"
          class="shrink-0"
          size="lg"
          [variant]="selected() === category.id ? 'solid' : 'outline'"
          [ariaPressed]="selected() === category.id"
          (clicked)="selectedChange.emit(category.id)"
        >
          {{ category.name }}
        </app-button>
      }
    </div>
  `,
})
export class CategoryFilter {
  readonly categories = input.required<readonly SpecialtyCategory[]>();

  /** Categoría elegida; `null` significa todas. */
  readonly selected = input.required<SpecialtyCategoryId | null>();

  readonly selectedChange = output<SpecialtyCategoryId | null>();

  private readonly strip = viewChild.required<ElementRef<HTMLElement>>('strip');

  constructor() {
    afterRenderEffect(() => {
      this.selected();
      const button = this.strip().nativeElement.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (button) this.center(button);
    });
  }

  protected revealFocused({ target }: FocusEvent): void {
    // Solo con teclado: mover la tira entre pulsar y soltar el ratón perdería el clic.
    if (target instanceof HTMLElement && target.matches(':focus-visible')) this.center(target);
  }

  /** Sin `scrollIntoView`, que también movería la página y pisaría la posición recuperada al volver. */
  private center(button: HTMLElement): void {
    const strip = this.strip().nativeElement;
    strip.scrollLeft = button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2;
  }
}
