/**
 * Diálogo de confirmación explícita para cancelar una programación de módulo antes de su finalización.
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';

import type { AdminModuleSessionApiDto } from '../training-catalog.models';

@Component({
  selector: 'app-training-catalog-cancel-session-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, TextFieldComponent],
  templateUrl: './training-catalog-cancel-session-dialog.html',
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class TrainingCatalogCancelSessionDialog {
  private readonly destroyRef = inject(DestroyRef);

  /** Controla visibilidad del `<dialog>`. */
  readonly open = input(false);

  /** Programación candidata a cancelarse. */
  readonly session = input<AdminModuleSessionApiDto | null>(null);

  /** Error RFC 7807 devuelto al intentar cancelar. */
  readonly cancelError = input('');

  /** Indica si la cancelación está en curso. */
  readonly submitting = input(false);

  /** Cierre sin confirmar (volver, backdrop o Escape). */
  readonly closed = output<void>();

  /** Confirmación explícita con motivo opcional. */
  readonly confirmed = output<string>();

  protected readonly reason = signal('');

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    this.destroyRef.onDestroy(() => {
      document.body.style.removeProperty('overflow');
    });

    effect(() => {
      const el = this.dialog()?.nativeElement;
      if (!el) {
        return;
      }
      if (this.open()) {
        this.reason.set('');
        document.body.style.overflow = 'hidden';
        if (!el.open && typeof el.showModal === 'function') {
          el.showModal();
        }
      } else {
        document.body.style.removeProperty('overflow');
        if (el.open && typeof el.close === 'function') {
          el.close();
        }
      }
    });
  }

  /** Cierra el diálogo nativo sin cancelar la programación. */
  protected onNativeClose(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }

  /** Emite la confirmación explícita con el motivo recortado. */
  protected onConfirm(event: Event): void {
    event.preventDefault();
    this.confirmed.emit(this.reason().trim());
  }
}
