
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  model,
  output,
  signal,
  viewChild
} from '@angular/core';

import { FormValueControl, transformedValue } from '@angular/forms/signals';

import { formatDate } from '@shared/utils/format-date';
import { parseDate } from '@shared/utils/parse-date';

const FORMAT_ERROR = 'Escribe la fecha como día/mes/año, por ejemplo 25/12/26.';

/**
 * Campo de fecha: se escribe o se elige en el calendario del navegador y se muestra como
 * `vie 25/12/26`. El valor utiliza el formato YYYY-MM-DD.
 *
 * @remarks
 * El texto se interpreta al salir del campo o con Enter. Si no es una fecha, se conserva para
 * corregirlo, el valor pasa a `''` y el campo de Signal Forms queda inválido.
 */
@Component({
  selector: 'app-date-picker',
  standalone: true,
  templateUrl: './date-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class DatePickerComponent implements FormValueControl<string> {

  /** Identificador HTML único del elemento input interno. */
  readonly inputId = input.required<string>();

  /** Texto que aparece encima del selector. */
  readonly label = input.required<string>();

  /** Fecha seleccionada en formato YYYY-MM-DD. */
  readonly value = model<string>('');

  /** Texto de ayuda debajo del selector. */
  readonly hint = input<string>('');

  /** Error mostrado bajo el selector; cede ante el de una fecha que no se entiende. */
  readonly errorMessage = input<string>('');

  /** Identificadores externos que se suman a `aria-describedby`. */
  readonly ariaDescribedBy = input<string | null>(null);

  protected readonly describedBy = computed(
    () =>
      [
        this.hint() ? `${this.inputId()}-hint` : null,
        this.error() ? `${this.inputId()}-error` : null,
        this.ariaDescribedBy(),
      ]
        .filter(Boolean)
        .join(' ') || null,
  );

  /** Fecha mínima permitida. */
  readonly min = input<string | undefined>(undefined);

  /** Fecha máxima permitida. */
  readonly max = input<string | undefined>(undefined);

  /** Fecha mínima (YYYY-MM-DD) usable junto con `[formField]`, que reserva `min`. */
  readonly minDate = input<string | undefined>(undefined);

  /** Fecha máxima (YYYY-MM-DD) usable junto con `[formField]`, que reserva `max`. */
  readonly maxDate = input<string | undefined>(undefined);

  /** Indica si el campo es obligatorio. */
  readonly required = input<boolean>(false);

  /** Indica si el campo está deshabilitado. */
  readonly disabled = input<boolean>(false);

  /** Estado de interacción del control. */
  readonly touched = input<boolean>(false);

  /** Notifica la nueva fecha al componente padre. */
  readonly dateChange = output<string>();

  /** Notifica cuando el control pierde el foco. */
  readonly touch = output<void>();

  private readonly textInput = viewChild.required<ElementRef<HTMLInputElement>>('textInput');
  private readonly nativeInput = viewChild.required<ElementRef<HTMLInputElement>>('nativeInput');

  protected readonly minLimit = computed(() => this.minDate() ?? this.min());
  protected readonly maxLimit = computed(() => this.maxDate() ?? this.max());

  /** Texto a medio escribir; mientras exista, un cambio externo del valor no lo reemplaza. */
  private readonly typing = signal<string | null>(null);

  private readonly rawText = transformedValue(this.value, {
    format: displayText,
    parse: (text) => {
      // Un valor ya mostrado conserva su siglo, que el año de dos cifras no distingue.
      if (text === displayText(this.value())) {
        return { value: this.value() };
      }
      const date = text.trim() ? parseDate(text) : '';
      return date === null
        ? { value: '', error: { kind: 'dateFormat', message: FORMAT_ERROR } }
        : { value: date };
    },
  });

  protected readonly text = computed(() => this.typing() ?? this.rawText());

  protected readonly error = computed(
    () => this.rawText.parseErrors()[0]?.message || this.errorMessage() || this.rangeError(),
  );

  private readonly rangeError = computed(() => {
    const value = this.value();
    const min = this.minLimit();
    const max = this.maxLimit();
    if (value && min && value < min) {
      return `La fecha no puede ser anterior al ${formatDate(min)}.`;
    }
    return value && max && value > max
      ? `La fecha no puede ser posterior al ${formatDate(max)}.`
      : '';
  });

  protected onType(event: Event): void {
    this.typing.set((event.target as HTMLInputElement).value);
  }

  protected onPick(event: Event): void {
    this.apply((event.target as HTMLInputElement).value);
  }

  protected commit(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    if (this.typing() !== null || text !== this.rawText()) {
      this.apply(text);
    }
  }

  protected onBlur(event: Event): void {
    this.commit(event);
    this.touch.emit();
  }

  /**
   * Coloca el foco en el campo de texto.
   */
  focus(options?: FocusOptions): void {
    this.textInput().nativeElement.focus(options);
  }

  /**
   * Abre el calendario del navegador.
   */
  openPicker(): void {
    if (this.disabled()) {
      return;
    }

    const input = this.nativeInput().nativeElement;
    if (typeof input.showPicker === 'function') {
      try {
        input.showPicker();
      } catch {
        // Algunos navegadores o entornos de prueba bloquean showPicker fuera de un gesto directo.
      }
    }
  }

  /**
   * Descarta lo escrito y vuelve a mostrar el valor.
   */
  reset(): void {
    this.typing.set(null);
    this.rawText.set(displayText(this.value()));
  }

  private apply(text: string): void {
    const previous = this.value();
    this.rawText.set(text);
    if (this.rawText.parseErrors().length === 0) {
      this.rawText.set(displayText(this.value()));
    }
    this.typing.set(null);
    this.textInput().nativeElement.value = this.rawText();
    if (this.value() !== previous) {
      this.dateChange.emit(this.value());
    }
  }
}

function displayText(value: string): string {
  return value ? formatDate(value) : '';
}
