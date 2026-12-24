import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal,
} from '@angular/core';

import { TextFieldComponent } from '../text-field/text-field.component';
import { ToggleComponent } from '../toggle/toggle.component';

const INVALID_CAPACITY_MESSAGE =
  'El cupo máximo debe ser un número entero mayor o igual a 0.';
const EMPTY_CAPACITY_MESSAGE =
  'Ingresa un cupo máximo entero mayor o igual a 0 o activa «Sin cupo límite».';

/**
 * Selector reutilizable de cupo máximo opcional con interruptor «Sin cupo límite».
 *
 * Vive en `shared`; no contiene lógica de negocio ni llamadas HTTP.
 * Emite `null` cuando no existe límite o un entero válido (`>= 0`) cuando se define tope.
 */
@Component({
  selector: 'app-capacity-selector',
  standalone: true,
  imports: [ToggleComponent, TextFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="flex flex-col gap-3">
      <app-toggle
        [label]="unlimitedLabel()"
        [description]="unlimitedDescription()"
        [checked]="unlimited()"
        [disabled]="disabled()"
        (checkedChange)="onUnlimitedToggle($event)"
        (touch)="onTouch()"
      />

      <app-text-field
        [inputId]="idPrefix() + '-capacity'"
        type="number"
        inputMode="numeric"
        min="0"
        [step]="1"
        [label]="label()"
        [placeholder]="unlimited() ? 'Sin límite' : placeholder()"
        [hint]="hint()"
        [value]="rawInput()"
        [disabled]="disabled() || unlimited()"
        [required]="!unlimited()"
        [status]="displayedError() ? 'error' : 'default'"
        [ariaInvalid]="displayedError() ? true : null"
        (valueChange)="onRawCapacityChange($event)"
        (touch)="onCapacityBlur()"
      />

      @if (displayedError()) {
        <p class="m-0 rounded-md bg-danger-soft px-3 py-2 text-xs text-dsc-danger" role="alert">
          {{ displayedError() }}
        </p>
      }
    </div>
  `,
})
export class CapacitySelectorComponent {
  /** Prefijo único para el `id` del campo numérico (`${idPrefix}-capacity`). */
  readonly idPrefix = input.required<string>();

  /** Valor actual del cupo: `null` significa sin cupo límite; entero `>= 0` fija tope. */
  readonly value = model<number | null>(null);

  /** Etiqueta del campo numérico de cupo máximo. */
  readonly label = input<string>('Cupo máximo');

  /** Etiqueta del interruptor para omitir el límite de cupo. */
  readonly unlimitedLabel = input<string>('Sin cupo límite');

  /** Descripción de ayuda del interruptor «Sin cupo límite». */
  readonly unlimitedDescription = input<string>(
    'Permite inscripciones sin tope de plazas.',
  );

  /** Placeholder mostrado cuando se habilita el ingreso de un cupo numérico. */
  readonly placeholder = input<string>('Ej. 30');

  /** Texto de ayuda debajo del campo numérico. */
  readonly hint = input<string>('');

  /** Deshabilita tanto el interruptor como el campo numérico. */
  readonly disabled = input<boolean>(false);

  /** Error externo opcional provisto por el formulario padre. */
  readonly errorMessage = input<string>('');

  /** Se emite cada vez que cambia el cupo efectivo (`null` o entero `>= 0`). */
  readonly capacityChange = output<number | null>();

  /** Indica si el control tiene una entrada inválida mientras «Sin cupo límite» está desactivado. */
  readonly invalidChange = output<boolean>();

  /** Se emite cuando cualquiera de los controles internos pierde el foco. */
  readonly touch = output<void>();

  /** Estado del interruptor «Sin cupo límite». */
  protected readonly unlimited = signal(true);

  /** Texto actual del campo numérico. */
  protected readonly rawInput = signal('');

  /** Error de validación local del campo numérico. */
  protected readonly localError = signal('');

  /** Mensaje de error combinado (externo o local). */
  protected readonly displayedError = computed(
    () => this.errorMessage() || this.localError(),
  );

  private lastSyncedValue: number | null | undefined = undefined;
  private lastFiniteValue: number | null = null;

  constructor() {
    effect(() => {
      const incoming = this.value();
      if (incoming === this.lastSyncedValue) {
        return;
      }
      this.applyExternalValue(incoming);
    });
  }

  /**
   * Restablece el estado interno del selector (útil al reabrir modales).
   *
   * @param nextValue - Cupo inicial (`null` para ilimitado o entero `>= 0`).
   */
  reset(nextValue: number | null = null): void {
    this.lastFiniteValue = nextValue !== null && nextValue >= 0 ? nextValue : null;
    this.applyExternalValue(nextValue);
  }

  /**
   * Alterna entre cupo ilimitado (`null`) y cupo finito editable.
   *
   * @param isUnlimited - Nuevo estado del interruptor.
   */
  protected onUnlimitedToggle(isUnlimited: boolean): void {
    this.unlimited.set(isUnlimited);
    this.localError.set('');

    if (isUnlimited) {
      this.rawInput.set('');
      this.syncValue(null);
      this.invalidChange.emit(false);
      return;
    }

    if (this.lastFiniteValue !== null) {
      this.rawInput.set(String(this.lastFiniteValue));
      this.syncValue(this.lastFiniteValue);
      this.invalidChange.emit(false);
      return;
    }

    this.rawInput.set('');
    this.syncValue(null);
    this.invalidChange.emit(true);
  }

  /**
   * Valida y propaga los cambios escritos en el campo numérico.
   *
   * @param raw - Texto ingresado en el input numérico.
   */
  protected onRawCapacityChange(raw: string): void {
    this.rawInput.set(raw);
    if (this.unlimited()) {
      return;
    }

    const trimmed = raw.trim();
    if (trimmed === '') {
      this.localError.set('');
      this.syncValue(null);
      this.invalidChange.emit(true);
      return;
    }

    const parsed = parseNonNegativeInteger(trimmed);
    if (parsed === null) {
      this.localError.set(INVALID_CAPACITY_MESSAGE);
      this.syncValue(null);
      this.invalidChange.emit(true);
      return;
    }

    this.localError.set('');
    this.lastFiniteValue = parsed;
    this.syncValue(parsed);
    this.invalidChange.emit(false);
  }

  /** Valida campo vacío al perder el foco cuando existe límite finito activo. */
  protected onCapacityBlur(): void {
    if (!this.unlimited() && this.rawInput().trim() === '') {
      this.localError.set(EMPTY_CAPACITY_MESSAGE);
      this.invalidChange.emit(true);
    }
    this.touch.emit();
  }

  /** Propaga el evento de pérdida de foco del interruptor. */
  protected onTouch(): void {
    this.touch.emit();
  }

  private applyExternalValue(incoming: number | null): void {
    this.lastSyncedValue = incoming;
    this.localError.set('');

    if (incoming === null) {
      this.unlimited.set(true);
      this.rawInput.set('');
      this.invalidChange.emit(false);
      return;
    }

    const normalized = Math.max(0, Math.trunc(incoming));
    this.unlimited.set(false);
    this.lastFiniteValue = normalized;
    this.rawInput.set(String(normalized));
    this.invalidChange.emit(false);
  }

  private syncValue(next: number | null): void {
    this.lastSyncedValue = next;
    this.value.set(next);
    this.capacityChange.emit(next);
  }
}

function parseNonNegativeInteger(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }
  return parsed;
}
