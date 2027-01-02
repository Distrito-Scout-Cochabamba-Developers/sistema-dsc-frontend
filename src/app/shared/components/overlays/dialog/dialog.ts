import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

/** Ancho máximo del panel del diálogo: `sm` confirmaciones, `md` formularios cortos, `lg` contenido amplio. */
export type DialogSize = 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<DialogSize, string> = {
  sm: 'w-[min(calc(100%-2rem),24rem)]',
  md: 'w-[min(calc(100%-2rem),32rem)]',
  lg: 'w-[min(calc(100%-2rem),48rem)]',
};

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

let nextDialogId = 0;

/**
 * Diálogo modal compartido sobre `<dialog>` nativo (`showModal()`).
 *
 * Proyecta el título con `[dialog-header]`, el contenido por defecto y las acciones con
 * `[dialog-footer]`. Es controlado: el padre decide `open` y debe ponerlo en `false` al recibir
 * `closed` (Esc, botón de cerrar o clic en el fondo). Al abrirse muestra el contenido desde el
 * principio y enfoca el elemento marcado con `dialog-initial-focus` o `autofocus`; si es un
 * contenedor, su primer control (sin marca, el primero del diálogo); atrapa el foco con Tab y, al cerrarse o destruirse,
 * lo devuelve al elemento que tenía el foco antes de abrirse.
 *
 * @example
 * <app-dialog [open]="abierto()" size="sm" (closed)="abierto.set(false)">
 *   <h2 dialog-header>Eliminar módulo</h2>
 *   <p>¿Seguro?</p>
 *   <div dialog-footer><app-button (clicked)="abierto.set(false)">Cancelar</app-button></div>
 * </app-dialog>
 */
@Component({
  selector: 'app-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dialog.html',
  host: { class: 'contents' },
})
export class DialogComponent {
  /** Muestra (`true`) u oculta (`false`) el diálogo modal. */
  readonly open = input(false);

  /** Ancho máximo del panel. */
  readonly size = input<DialogSize>('md');

  /**
   * Si es `false`, Esc, el clic en el fondo y el botón de cerrar no hacen nada (el botón no se
   * muestra). Útil mientras se guarda una acción que no debe interrumpirse.
   */
  readonly dismissible = input(true);

  /** Nombre accesible del botón de cerrar. */
  readonly closeLabel = input('Cerrar');

  /** El usuario pidió cerrar el diálogo (Esc, botón de cerrar o clic en el fondo). */
  readonly closed = output<void>();

  protected readonly titleId = `app-dialog-title-${nextDialogId++}`;
  protected readonly panelClasses = computed(
    () =>
      `${SIZE_CLASSES[this.size()]} fixed inset-0 m-auto h-fit max-h-[min(90dvh,48rem)] overflow-hidden rounded-2xl border border-dsc-border bg-dsc-background p-0 text-dsc-text shadow-xl backdrop:bg-dsc-text/55`,
  );

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private returnFocusTo: HTMLElement | null = null;
  private previousBodyOverflow: string | null = null;
  private pointerDownTarget: EventTarget | null = null;

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.open() && !el.open) {
        this.show(el);
      } else if (!this.open() && el.open) {
        el.close();
        this.release();
      }
    });

    inject(DestroyRef).onDestroy(() => {
      if (this.previousBodyOverflow !== null) {
        this.release();
      }
    });
  }

  protected requestClose(): void {
    if (this.dismissible()) {
      this.closed.emit();
    }
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.requestClose();
  }

  /** El navegador puede cerrar el `<dialog>` sin `cancel` cancelable (p. ej. Esc repetido en Chrome). */
  protected onNativeClose(): void {
    if (!this.open()) {
      return;
    }
    if (this.dismissible()) {
      this.release();
      this.closed.emit();
    } else {
      this.dialog().nativeElement.showModal();
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    this.pointerDownTarget = event.target;
  }

  /** Solo cierra si el clic empezó y terminó en el fondo: arrastrar una selección hacia afuera no cuenta. */
  protected onClick(event: MouseEvent): void {
    const startedAt = this.pointerDownTarget ?? event.target;
    this.pointerDownTarget = null;
    if (event.target === event.currentTarget && startedAt === event.currentTarget) {
      this.requestClose();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') {
      return;
    }
    const focusables = this.focusables();
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !this.dialog().nativeElement.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private show(el: HTMLDialogElement): void {
    this.returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.showModal();
    // El navegador recuerda el desplazamiento de la apertura anterior.
    this.body().nativeElement.scrollTop = 0;
    const marked = el.querySelector<HTMLElement>('[dialog-initial-focus], [autofocus]');
    const initial = marked?.matches(FOCUSABLE)
      ? marked
      : (marked?.querySelector<HTMLElement>(FOCUSABLE) ?? this.focusables()[0] ?? el);
    initial.focus();
  }

  private release(): void {
    document.body.style.overflow = this.previousBodyOverflow ?? '';
    this.previousBodyOverflow = null;
    const target = this.returnFocusTo;
    this.returnFocusTo = null;
    if (target?.isConnected) {
      target.focus();
    }
  }

  private focusables(): HTMLElement[] {
    return Array.from(this.dialog().nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE));
  }
}
