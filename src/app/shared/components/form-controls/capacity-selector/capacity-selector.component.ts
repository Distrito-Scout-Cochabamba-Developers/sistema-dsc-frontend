import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { TextFieldComponent } from '../text-field/text-field.component';

const INVALID_CAPACITY_MESSAGE =
  'Ingresa un número entero mayor o igual a 0, o deja el campo vacío para no poner límite.';

/**
 * Campo de cupo máximo opcional: vacío significa sin límite (`null`).
 *
 * Vive en `shared`; no contiene lógica de negocio ni llamadas HTTP.
 */
@Component({
  selector: 'app-capacity-selector',
  standalone: true,
  imports: [TextFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <app-text-field
      [inputId]="idPrefix() + '-capacity'"
      inputMode="numeric"
      autocomplete="off"
      [label]="label()"
      [placeholder]="placeholder()"
      [hint]="hint()"
      [value]="rawInput()"
      [disabled]="disabled()"
      [errorMessage]="displayedError()"
      (valueChange)="onRawCapacityChange($event)"
      (touch)="touch.emit()"
    />
  `,
})
export class CapacitySelectorComponent {
  /** Prefijo único para el `id` del campo (`${idPrefix}-capacity`). */
  readonly idPrefix = input.required<string>();

  /** Cupo actual: `null` significa sin límite; entero `>= 0` fija tope. */
  readonly value = model<number | null>(null);

  /** Etiqueta del campo. */
  readonly label = input<string>('Cupo máximo (opcional)');

  /** Texto del campo vacío. */
  readonly placeholder = input<string>('Sin límite');

  /** Texto de ayuda debajo del campo. */
  readonly hint = input<string>('');

  /** Deshabilita el campo. */
  readonly disabled = input<boolean>(false);

  /** Error externo opcional provisto por el formulario padre. */
  readonly errorMessage = input<string>('');

  /** Se emite cada vez que cambia el cupo efectivo (`null` o entero `>= 0`). */
  readonly capacityChange = output<number | null>();

  /** Indica si el texto ingresado no es un cupo válido. */
  readonly invalidChange = output<boolean>();

  /** Se emite cuando el campo pierde el foco. */
  readonly touch = output<void>();

  protected readonly rawInput = signal('');
  private readonly localError = signal('');
  protected readonly displayedError = computed(() => this.localError() || this.errorMessage());

  private readonly field = viewChild.required(TextFieldComponent);
  private lastSyncedValue: number | null | undefined = undefined;

  constructor() {
    effect(() => {
      const incoming = this.value();
      if (incoming !== this.lastSyncedValue) {
        this.reset(incoming);
      }
    });
  }

  /**
   * Restablece el texto y los errores del campo (útil al reabrir modales).
   *
   * @param nextValue - Cupo inicial (`null` para sin límite).
   */
  reset(nextValue: number | null = null): void {
    this.lastSyncedValue = nextValue;
    this.localError.set('');
    this.rawInput.set(nextValue === null ? '' : String(nextValue));
    this.invalidChange.emit(false);
  }

  /** Enfoca el campo. */
  focus(options?: FocusOptions): void {
    this.field().focus(options);
  }

  /**
   * Valida y propaga lo escrito.
   *
   * @param raw - Texto ingresado.
   */
  protected onRawCapacityChange(raw: string): void {
    this.rawInput.set(raw);
    const trimmed = raw.trim();
    const parsed = parseNonNegativeInteger(trimmed);
    const invalid = trimmed !== '' && parsed === null;

    this.localError.set(invalid ? INVALID_CAPACITY_MESSAGE : '');
    this.lastSyncedValue = parsed;
    this.value.set(parsed);
    this.capacityChange.emit(parsed);
    this.invalidChange.emit(invalid);
  }
}

function parseNonNegativeInteger(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}
