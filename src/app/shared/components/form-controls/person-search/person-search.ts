import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';

const SEARCH_DEBOUNCE_MS = 300;

/** Persona ofrecida como candidato en {@link PersonSearch}. */
export interface PersonSearchOption {
  /** Identificador de la persona. */
  readonly personId: number;
  /** Nombre completo. */
  readonly fullName: string;
  /** Carnet de Identidad; se omite si la búsqueda no lo entrega. */
  readonly ci?: string;
  /** Texto secundario opcional (grupo, rama). */
  readonly secondaryText?: string;
}

/**
 * Campo de búsqueda de persona por Carnet de Identidad o nombre con lista de candidatos
 * (combobox ARIA navegable por teclado). No hace HTTP: el padre busca al recibir `searchChange`
 * y entrega los resultados en `candidates`.
 *
 * @remarks
 * `searchChange` emite el texto sin espacios en los extremos tras una pausa al escribir, también si
 * es más corto que `minLength` (el padre descarta resultados viejos); la lista solo se abre desde
 * `minLength` caracteres. Desde que cambia el texto hasta que se emite, los candidatos anteriores se
 * retiran y no se pueden elegir; después, el padre debe activar `searching` o entregar los nuevos.
 */
@Component({
  selector: 'app-person-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './person-search.html',
  host: { class: 'block' },
})
export class PersonSearch {
  /** Identificador del campo; también prefijo de los `id` de la lista. */
  readonly inputId = input.required<string>();

  /** Etiqueta del campo. */
  readonly label = input.required<string>();

  /** Candidatos de la última búsqueda, provistos por el padre. */
  readonly candidates = input<readonly PersonSearchOption[]>([]);

  /** Hay una búsqueda en curso. */
  readonly searching = input(false);

  /** Error de la última búsqueda. */
  readonly searchError = input('');

  /** Texto de ejemplo del campo. */
  readonly placeholder = input('Carnet de Identidad o nombre');

  /** Ayuda bajo el campo: por qué datos se puede buscar. */
  readonly hint = input('Busca por Carnet de Identidad o por nombre y apellidos.');

  /** Caracteres mínimos para buscar; con `0` la lista se abre al enfocar o pulsar el campo. */
  readonly minLength = input(3);

  /** Texto a buscar, tras la pausa al escribir. */
  readonly searchChange = output<string>();

  /** Candidato elegido. */
  readonly selectionChange = output<PersonSearchOption>();

  protected readonly query = signal('');
  protected readonly open = signal(false);
  protected readonly activeIndex = signal(-1);

  /** Último texto emitido en `searchChange`. */
  private readonly emitted = signal('');

  private timer: ReturnType<typeof setTimeout> | undefined;

  protected readonly listboxId = computed(() => `${this.inputId()}-listbox`);
  protected readonly hintId = computed(() => `${this.inputId()}-hint`);
  protected readonly errorId = computed(() => `${this.inputId()}-error`);

  protected readonly trimmed = computed(() => this.query().trim());
  protected readonly tooShort = computed(
    () => this.trimmed().length > 0 && this.trimmed().length < this.minLength(),
  );

  protected readonly expanded = computed(
    () => this.open() && this.trimmed().length >= this.minLength() && !this.searchError(),
  );

  /** Los candidatos recibidos no corresponden todavía al texto escrito. */
  protected readonly pending = computed(
    () => this.searching() || this.emitted() !== this.trimmed(),
  );

  protected readonly noResults = computed(
    () => !this.pending() && this.candidates().length === 0,
  );

  protected readonly activeOptionId = computed(() => {
    const index = this.activeIndex();
    return this.expanded() && !this.pending() && index >= 0 && index < this.candidates().length
      ? this.optionId(index)
      : null;
  });

  private readonly optionElements = viewChildren<ElementRef<HTMLElement>>('optionElement');

  constructor() {
    afterRenderEffect(() => {
      const id = this.activeOptionId();
      const option = this.optionElements().find(({ nativeElement }) => nativeElement.id === id);
      // jsdom no implementa `scrollIntoView()`.
      option?.nativeElement.scrollIntoView?.({ block: 'nearest' });
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected optionId(index: number): string {
    return `${this.inputId()}-option-${index}`;
  }

  protected onInput(value: string): void {
    this.query.set(value);
    this.open.set(true);
    this.activeIndex.set(-1);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      const search = value.trim();
      this.emitted.set(search);
      this.searchChange.emit(search);
    }, SEARCH_DEBOUNCE_MS);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.pending() ? 0 : this.candidates().length;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.open.set(true);
        if (count > 0) {
          this.activeIndex.update((index) => (index + 1) % count);
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (count > 0) {
          this.activeIndex.update((index) => (index <= 0 ? count - 1 : index - 1));
        }
        break;
      case 'Enter': {
        const active = this.activeOptionId() ? this.candidates()[this.activeIndex()] : undefined;
        if (active) {
          event.preventDefault();
          this.select(active);
        }
        break;
      }
      case 'Escape':
        if (this.expanded()) {
          event.preventDefault();
          event.stopPropagation();
          this.close();
        }
        break;
    }
  }

  protected select(option: PersonSearchOption): void {
    this.close();
    this.selectionChange.emit(option);
  }

  protected close(): void {
    this.open.set(false);
    this.activeIndex.set(-1);
  }
}
