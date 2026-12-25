import {
  ChangeDetectionStrategy,
  Component,
  afterRenderEffect,
  computed,
  input,
  resource,
  signal,
} from '@angular/core';

import { publicUrl } from '@core/utils/public-url.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';

import { specialtyPath } from '../../services/specialty-urls';
import type { Specialty } from '../../specialty.models';

/** Módulos blancos alrededor del código que exige el estándar QR. */
const QUIET_ZONE = 4;

/**
 * Impresión de la ficha: botón en pantalla y, solo en papel, el QR con la dirección pública.
 *
 * @remarks
 * El QR se genera al abrir la ficha y no al pulsar el botón, para que también esté con Ctrl+P.
 */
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
      (clicked)="requestPrint()"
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
    <div class="hidden w-[38mm] text-center print:block">
      @if (qr.hasValue()) {
        <svg
          data-testid="print-qr"
          class="block w-full bg-white"
          role="img"
          aria-label="Código QR de esta ficha"
          shape-rendering="crispEdges"
          [attr.viewBox]="'0 0 ' + qr.value().size + ' ' + qr.value().size"
        >
          <path fill="#000" [attr.d]="qr.value().path" />
        </svg>
      }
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

  protected readonly qr = resource({
    params: () => this.url(),
    loader: ({ params }) => draw(params),
  });

  private readonly printRequested = signal(false);

  constructor() {
    afterRenderEffect(() => {
      if (!this.printRequested() || this.qr.isLoading()) return;
      this.printRequested.set(false);
      window.print();
    });
  }

  protected requestPrint(): void {
    if (this.qr.error()) this.qr.reload();
    this.printRequested.set(true);
  }
}

/** Genera el QR como un único trazo SVG: módulos contiguos sin rendijas a cualquier escala. */
async function draw(url: string): Promise<{ readonly size: number; readonly path: string }> {
  // `uqr` codifica en el navegador, sin dependencias ni enviar la dirección a un servicio externo.
  const { encode } = await import('uqr');
  const { data, size } = encode(url, { ecc: 'M', border: QUIET_ZONE });
  const path = data.flatMap((row, y) =>
    row.map((dark, x) => {
      if (!dark || row[x - 1]) return '';
      const end = row.indexOf(false, x);
      return `M${x} ${y}h${end - x}v1H${x}z`;
    }),
  );
  return { size, path: path.join('') };
}
