import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

const BYTES_PER_MB = 1024 * 1024;

// PROVISIONAL(#185): reemplazar por `app-file-upload` de `shared/` y borrar esta carpeta.
/**
 * Selector de archivos con arrastrar y soltar, validación en cliente de tipo y tamaño, lista de
 * archivos elegidos y botón para quitarlos. No hace HTTP: emite los `File` al padre.
 *
 * @remarks
 * Versión provisional con la API del ticket #185, limitada a lo que usa el historial formativo.
 * Con `multiple = false` elegir otro archivo reemplaza al anterior.
 */
@Component({
  selector: 'app-file-upload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './file-upload.html',
  host: { class: 'block' },
})
export class FileUploadComponent {
  /** Identificador del `<input type="file">`. */
  readonly inputId = input.required<string>();

  /** Etiqueta del campo. */
  readonly label = input.required<string>();

  /** Tipos aceptados, como el atributo `accept`: MIME (`image/png`, `image/*`) o extensiones (`.pdf`). */
  readonly accept = input<string>('');

  /** Tamaño máximo por archivo, en MB. */
  readonly maxSizeMb = input<number>(50);

  /** Permite elegir varios archivos. */
  readonly multiple = input(false);

  /** Marca el campo como obligatorio. */
  readonly required = input(false);

  /** Deshabilita el selector. */
  readonly disabled = input(false);

  /** Error que decide el padre (p. ej. archivo obligatorio o rechazado por la API). */
  readonly errorMessage = input('');

  /** Lista vigente de archivos elegidos tras cada cambio. */
  readonly filesChange = output<readonly File[]>();

  protected readonly files = signal<readonly File[]>([]);
  protected readonly localError = signal('');
  protected readonly dragging = signal(false);

  protected readonly error = computed(() => this.localError() || this.errorMessage());
  protected readonly errorId = computed(() => `${this.inputId()}-error`);
  protected readonly hintId = computed(() => `${this.inputId()}-hint`);
  protected readonly describedBy = computed(() =>
    this.error() ? `${this.hintId()} ${this.errorId()}` : this.hintId(),
  );
  protected readonly hint = computed(() => {
    const types = acceptedTypeLabels(this.accept());
    const size = `hasta ${this.maxSizeMb()} MB`;
    return types ? `${types}, ${size}.` : `Archivo de ${size}.`;
  });

  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  protected onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.add(Array.from(target.files ?? []));
    target.value = '';
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.disabled()) {
      this.dragging.set(true);
    }
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    if (!this.disabled()) {
      this.add(Array.from(event.dataTransfer?.files ?? []));
    }
  }

  protected remove(file: File): void {
    this.localError.set('');
    this.update(this.files().filter((item) => item !== file));
    this.fileInput().nativeElement.focus();
  }

  protected formatSize(bytes: number): string {
    return bytes >= BYTES_PER_MB
      ? `${(bytes / BYTES_PER_MB).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  private add(selected: readonly File[]): void {
    if (selected.length === 0) {
      return;
    }
    const candidates = this.multiple() ? selected : selected.slice(0, 1);
    const rejected = candidates.map((file) => this.rejection(file)).find(Boolean);
    if (rejected) {
      this.localError.set(rejected);
      return;
    }
    this.localError.set('');
    this.update(this.multiple() ? [...this.files(), ...candidates] : candidates);
  }

  private update(files: readonly File[]): void {
    this.files.set(files);
    this.filesChange.emit(files);
  }

  private rejection(file: File): string {
    if (!matchesAccept(file, this.accept())) {
      return `«${file.name}» no es de un tipo permitido (${acceptedTypeLabels(this.accept())}).`;
    }
    if (file.size > this.maxSizeMb() * BYTES_PER_MB) {
      return `«${file.name}» supera el tamaño máximo de ${this.maxSizeMb()} MB.`;
    }
    return '';
  }
}

function acceptTokens(accept: string): string[] {
  return accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

function matchesAccept(file: File, accept: string): boolean {
  const tokens = acceptTokens(accept);
  if (tokens.length === 0) {
    return true;
  }
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith('.')) {
      return name.endsWith(token);
    }
    if (token.endsWith('/*')) {
      return type.startsWith(token.slice(0, -1));
    }
    return type === token;
  });
}

function acceptedTypeLabels(accept: string): string {
  const labels = acceptTokens(accept).map((token) =>
    token.startsWith('.') ? token.slice(1).toUpperCase() : (token.split('/')[1] ?? token).toUpperCase(),
  );
  return labels.length > 1
    ? `${labels.slice(0, -1).join(', ')} o ${labels.at(-1)}`
    : (labels[0] ?? '');
}
