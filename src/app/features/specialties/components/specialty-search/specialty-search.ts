import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';

/**
 * Buscador de especialidades que emite mientras se escribe (presentational).
 *
 * @remarks
 * En pantallas táctiles sube al enfocarlo, justo debajo del encabezado fijo, para que los
 * resultados queden sobre el teclado virtual. El padre debe dejar debajo una pantalla de alto.
 */
@Component({
  selector: 'app-specialty-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TextFieldComponent],
  host: {
    class: 'block scroll-mt-[calc(var(--header-height)+0.5rem)] md:max-w-md',
    '(focusin)': 'revealResults($event)',
  },
  template: `
    <form role="search" (submit)="finish($event)">
      <app-text-field
        inputId="buscar-especialidad"
        type="search"
        size="lg"
        leadingIcon="search"
        autocomplete="off"
        label="Buscar por nombre o interés"
        placeholder="Por ejemplo: nudos"
        clearLabel="Borrar la búsqueda"
        [value]="query()"
        (valueChange)="queryChange.emit($event)"
      />
    </form>
  `,
})
export class SpecialtySearch {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly field = viewChild.required(TextFieldComponent);

  readonly query = input.required<string>();

  readonly queryChange = output<string>();

  /** Lleva el foco al campo. */
  focus(): void {
    this.field().focus();
  }

  protected revealResults({ target }: FocusEvent): void {
    if (target instanceof HTMLInputElement && isTouch()) {
      this.host.scrollIntoView({ block: 'start' });
    }
  }

  /** Los resultados ya están a la vista: en táctil, «Buscar» solo cierra el teclado. */
  protected finish(event: Event): void {
    event.preventDefault();
    if (isTouch() && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
}

function isTouch(): boolean {
  return globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
}
