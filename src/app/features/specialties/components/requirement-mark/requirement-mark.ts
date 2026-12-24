import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Casilla de la marca personal de un requisito (presentational).
 *
 * @remarks
 * Local y no `app-checkbox`: su nombre accesible es el texto del requisito, que se presenta aparte,
 * y toda la fila es zona táctil. El contenedor debe ser `relative`.
 */
@Component({
  selector: 'app-requirement-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <label class="flex cursor-pointer after:absolute after:inset-0">
      <input
        type="checkbox"
        data-testid="requirement-mark"
        class="relative z-1 m-0 size-6 scroll-mt-48 scroll-mb-8 cursor-pointer accent-dsc-primary-hover outline-none"
        [attr.aria-labelledby]="labelledBy()"
        [checked]="marked()"
        (change)="markedChange.emit($any($event.target).checked)"
      />
    </label>
  `,
})
export class RequirementMark {
  readonly marked = input.required<boolean>();

  /** Id del elemento con el texto del requisito. */
  readonly labelledBy = input.required<string>();

  readonly markedChange = output<boolean>();
}
