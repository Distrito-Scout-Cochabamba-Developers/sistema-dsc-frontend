import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { publicUrl } from '@core/utils/public-url.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

import { specialtyPath } from '../../services/specialty-urls';
import type { Specialty } from '../../specialty.models';

/** Acción que no se pudo completar y obliga a copiar la dirección a mano. */
type FailedAction = 'share' | 'copy';

/**
 * Acciones de la ficha: compartir con el dispositivo y copiar el enlace público.
 *
 * @remarks
 * Las demás acciones se proyectan como contenido. En papel solo se ocultan los botones propios,
 * para que una acción proyectada pueda imprimir lo suyo.
 */
@Component({
  selector: 'app-specialty-actions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, TextFieldComponent],
  host: {
    // En móvil el icono va sobre el texto para que las tres acciones quepan en una fila.
    class:
      'flex gap-2 max-sm:w-full max-sm:*:flex-auto max-sm:[&_app-button]:block max-sm:[&_app-button>button]:w-full max-sm:[&_app-button>button]:flex-col max-sm:[&_app-button>button]:gap-1 max-sm:[&_app-button>button]:px-2 print:contents',
  },
  template: `
    @if (canShare) {
      <app-button data-testid="share" class="print:hidden" variant="outline" (clicked)="share()">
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
          <path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </svg>
        Compartir
      </app-button>
    }
    <app-button data-testid="copy-link" class="print:hidden" variant="outline" (clicked)="copy()">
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
        <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
        <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
      </svg>
      Copiar enlace
    </app-button>
    <ng-content />

    <app-dialog size="sm" [open]="failed() !== null" (closed)="failed.set(null)">
      <h2 dialog-header class="m-0">
        {{
          failed() === 'share'
            ? 'No se pudo abrir el menú para compartir'
            : 'No se pudo copiar el enlace'
        }}
      </h2>
      <app-text-field
        data-testid="manual-link"
        inputId="specialty-manual-link"
        label="Enlace de la ficha"
        hint="Ya está seleccionado: cópialo con el menú de tu dispositivo o con el teclado."
        size="lg"
        [readonlyMode]="true"
        [value]="url()"
      />
    </app-dialog>
  `,
})
export class SpecialtyActions {
  private readonly toasts = inject(NotificationToastService);
  private readonly injector = inject(Injector);

  readonly specialty = input.required<Specialty>();

  protected readonly canShare = typeof navigator.share === 'function';
  protected readonly url = computed(() => publicUrl(specialtyPath(this.specialty())));
  protected readonly failed = linkedSignal<Specialty, FailedAction | null>({
    source: this.specialty,
    computation: () => null,
  });

  private readonly manualLink = viewChild.required(TextFieldComponent);

  protected async share(): Promise<void> {
    try {
      await navigator.share({ url: this.url() });
    } catch (error) {
      if (!closedOrAlreadyOpen(error)) this.offerManualCopy('share');
    }
  }

  protected async copy(): Promise<void> {
    try {
      // En un contexto no seguro `clipboard` no existe: el TypeError también lleva a la copia manual.
      await navigator.clipboard.writeText(this.url());
      this.toasts.success('Enlace copiado');
    } catch {
      this.offerManualCopy('copy');
    }
  }

  private offerManualCopy(action: FailedAction): void {
    this.failed.set(action);
    afterNextRender(() => this.manualLink().select(), { injector: this.injector });
  }
}

/** La persona cerró el selector (`AbortError`) o pulsó de nuevo con él abierto (`InvalidStateError`). */
function closedOrAlreadyOpen(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'AbortError' || error.name === 'InvalidStateError')
  );
}
