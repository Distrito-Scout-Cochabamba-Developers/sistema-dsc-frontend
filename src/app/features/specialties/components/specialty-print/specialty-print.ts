import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { publicUrl } from '@core/utils/public-url.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';

import { specialtyPath } from '../../services/specialty-urls';
import type { Specialty } from '../../specialty.models';

/** Impresión de la ficha: botón en pantalla y, solo en papel, su dirección pública. */
@Component({
  selector: 'app-specialty-print',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  host: { class: 'block' },
  template: `
    <app-button
      data-testid="print-button"
      class="print:hidden"
      variant="outline"
      (clicked)="print()"
    >
      <svg
        button-icon-left
        class="size-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"
        />
        <path d="M6 14h12v7H6z" />
      </svg>
      Imprimir
    </app-button>
    <div class="hidden w-[38mm] text-right print:block">
      <p data-testid="print-address" class="text-xs leading-tight wrap-anywhere">
        @for (part of addressParts(); track $index) {
          <span class="inline-block max-w-full">{{ part }}</span>
        }
      </p>
    </div>
  `,
})
export class SpecialtyPrint {
  readonly specialty = input.required<Specialty>();

  protected readonly url = computed(() => publicUrl(specialtyPath(this.specialty())));
  /** La dirección cortada tras cada «/», para partirla ahí al escribirla en varias líneas. */
  protected readonly addressParts = computed(() => this.url().split(/(?<=[^/]\/)(?=[^/])/));

  protected print(): void {
    window.print();
  }
}
