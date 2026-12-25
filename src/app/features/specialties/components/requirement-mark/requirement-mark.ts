import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Casilla de la marca personal de un requisito (presentational).
 *
 * @remarks
 * Local y no `app-checkbox`: su nombre accesible es el texto del requisito, que se presenta aparte,
 * y toda la fila es zona táctil. El contenedor debe ser `relative`. En papel la sustituye un recuadro
 * siempre vacío.
 */
@Component({
  selector: 'app-requirement-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <label class="flex cursor-pointer after:absolute after:inset-0 print:hidden">
      <input
        type="checkbox"
        data-testid="requirement-mark"
        class="relative z-1 m-0 size-6 scroll-mt-[calc(var(--header-height)+9.25rem)] scroll-mb-8 cursor-pointer accent-dsc-primary-hover outline-none"
        [attr.aria-labelledby]="labelledBy()"
        [checked]="marked()"
        (change)="markedChange.emit($any($event.target).checked)"
      />
    </label>
    <span
      data-testid="requirement-print-box"
      class="hidden size-5 border-2 border-dsc-text print:block"
      aria-hidden="true"
    ></span>
  `,
})
export class RequirementMark {
  readonly marked = input.required<boolean>();

  /** Id del elemento con el texto del requisito. */
  readonly labelledBy = input.required<string>();

  readonly markedChange = output<boolean>();
}
