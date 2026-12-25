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
      'flex gap-2 max-sm:w-full max-sm:*:flex-auto not-print:max-sm:[&_app-button]:block not-print:max-sm:[&_app-button>button]:w-full not-print:max-sm:[&_app-button>button]:flex-col not-print:max-sm:[&_app-button>button]:gap-1 not-print:max-sm:[&_app-button>button]:px-2 print:contents',
  },
  templateUrl: './specialty-actions.html',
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
