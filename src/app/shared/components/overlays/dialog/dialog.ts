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

import { isFocusLost } from '@shared/utils/focus';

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
  '[tabindex]',
]
  .map((selector) => `${selector}:not([tabindex="-1"])`)
  .join(',');

let nextDialogId = 0;

/** Diálogos abiertos, del primero al que está encima; solo este último puede mover el foco. */
const openDialogs: DialogComponent[] = [];

/** `overflow` del body antes de abrir el primer diálogo; se restaura al cerrar el último. */
let pageOverflow = '';

/**
 * Diálogo modal compartido sobre `<dialog>` nativo (`showModal()`).
 *
 * Proyecta el título con `[dialog-header]`, el contenido por defecto y las acciones con
 * `[dialog-footer]`. Es controlado: el padre decide `open` y debe ponerlo en `false` al recibir
 * `closed` (Esc, botón de cerrar o clic en el fondo). Al abrirse muestra el contenido desde el
 * principio y enfoca el elemento marcado con `dialog-initial-focus` o `autofocus`; si es un
 * contenedor, su primer control (sin marca, el primero del diálogo); atrapa el foco con Tab y, al cerrarse o destruirse,
 * lo devuelve al elemento que tenía el foco antes de abrirse. Si el control enfocado se deshabilita o
 * desaparece, el propio diálogo guarda el foco y se lo devuelve cuando vuelve a estar disponible,
 * salvo que el padre ya lo haya movido.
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
      `${SIZE_CLASSES[this.size()]} fixed inset-0 m-auto h-fit max-h-[min(90dvh,48rem)] overflow-hidden rounded-2xl border border-dsc-border bg-dsc-background p-0 text-dsc-text shadow-xl outline-none backdrop:bg-dsc-text/55`,
  );

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private returnFocusTo: HTMLElement | null = null;
  private pointerDownTarget: EventTarget | null = null;
  private lastFocused: HTMLElement | null = null;
  private readonly controlsObserver = new MutationObserver(() => this.recoverFocus());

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
      if (openDialogs.includes(this)) {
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

  protected onFocusIn(event: FocusEvent): void {
    if (openDialogs.at(-1) === this) {
      const target = event.target as HTMLElement;
      this.lastFocused = target === this.dialog().nativeElement ? null : target;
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
    const panel = this.dialog().nativeElement;
    if (event.shiftKey && (active === first || active === panel || !panel.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private show(el: HTMLDialogElement): void {
    this.returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (openDialogs.length === 0) {
      pageOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openDialogs.push(this);
    this.controlsObserver.observe(el, { subtree: true, childList: true, attributeFilter: ['disabled'] });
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
    this.controlsObserver.disconnect();
    openDialogs.splice(openDialogs.indexOf(this), 1);
    this.lastFocused = null;
    if (openDialogs.length === 0) {
      document.body.style.overflow = pageOverflow;
    }
    const target = this.returnFocusTo;
    this.returnFocusTo = null;
    if (target?.isConnected) {
      target.focus();
    }
    openDialogs.at(-1)?.recoverFocus();
  }

  /** Si nada útil tiene el foco, lo devuelve al último control enfocado o, si no se puede, lo guarda en el diálogo. */
  private recoverFocus(): void {
    if (openDialogs.at(-1) !== this || !isFocusLost()) {
      return;
    }
    const control = this.lastFocused;
    if (control?.isConnected && !control.matches(':disabled')) {
      control.focus({ preventScroll: true });
      return;
    }
    this.dialog().nativeElement.focus({ preventScroll: true });
    this.lastFocused = control;
  }

  private focusables(): HTMLElement[] {
    return Array.from(this.dialog().nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE));
  }
}
