import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { isFocusLost } from '@shared/utils/focus';

import { DialogComponent, type DialogSize } from './dialog';

@Component({
  imports: [DialogComponent],
  template: `
    <button type="button" data-testid="opener" (click)="open.set(true)">abrir</button>
    <app-dialog
      [open]="open()"
      [size]="size()"
      [dismissible]="dismissible()"
      (closed)="onClosed()"
    >
      <h2 dialog-header data-testid="title">Título</h2>
      <input data-testid="first-field" />
      <input data-testid="last-field" />
      <div dialog-footer>
        <button type="button" data-testid="footer-action">acción</button>
      </div>
    </app-dialog>
  `,
})
class TestHost {
  readonly open = signal(false);
  readonly size = signal<DialogSize>('md');
  readonly dismissible = signal(true);
  closedCount = 0;

  onClosed(): void {
    this.closedCount++;
    this.open.set(false);
  }
}

@Component({
  imports: [DialogComponent],
  template: `
    <button type="button" data-testid="opener" (click)="shown.set(true)">abrir</button>
    @if (shown()) {
      <app-dialog [open]="true">
        <h2 dialog-header>Título</h2>
        <input data-testid="field" />
      </app-dialog>
    }
  `,
})
class ConditionalHost {
  readonly shown = signal(false);
}

@Component({
  imports: [DialogComponent],
  template: `
    <app-dialog [open]="open()">
      <h2 dialog-header>Título</h2>
      <p data-testid="text">Texto</p>
      <div dialog-initial-focus>
        <input tabindex="-1" aria-hidden="true" />
        <input data-testid="marked-field" />
      </div>
    </app-dialog>
  `,
})
class MarkedHost {
  readonly open = signal(true);
}

@Component({
  imports: [DialogComponent],
  template: `
    <app-dialog [open]="true">
      <h2 dialog-header>Título</h2>
      <input data-testid="field" />
      <p tabindex="-1" data-testid="reason">Motivo</p>
      @if (!removed()) {
        <button type="button" data-testid="action" [disabled]="busy()">acción</button>
      }
    </app-dialog>
    <app-dialog [open]="nestedOpen()">
      <h2 dialog-header>Anidado</h2>
      <button type="button" data-testid="nested-action" dialog-initial-focus [disabled]="nestedBusy()">acción</button>
    </app-dialog>
  `,
})
class BusyHost {
  readonly busy = signal(false);
  readonly removed = signal(false);
  readonly nestedOpen = signal(false);
  readonly nestedBusy = signal(false);
}

@Component({
  imports: [DialogComponent],
  template: `
    <app-dialog [open]="lower()"><h2 dialog-header>Inferior</h2></app-dialog>
    <app-dialog [open]="upper()"><h2 dialog-header>Superior</h2></app-dialog>
  `,
})
class StackedHost {
  readonly lower = signal(true);
  readonly upper = signal(false);
}

/** jsdom no implementa `showModal()` ni `close()`: se emulan con el atributo `open` y el evento `close`. */
function polyfillDialog(): void {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & Record<string, unknown>;
  if (typeof proto.showModal !== 'function') {
    proto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
  }
  if (typeof proto.close !== 'function') {
    proto.close = function (this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return;
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  }
}

function setup(): { fixture: ComponentFixture<TestHost>; host: TestHost; root: HTMLElement } {
  polyfillDialog();
  const fixture = TestBed.createComponent(TestHost);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  return { fixture, host: fixture.componentInstance, root: fixture.nativeElement as HTMLElement };
}

function byTestId<T extends HTMLElement = HTMLElement>(root: HTMLElement, id: string): T {
  return root.querySelector<T>(`[data-testid="${id}"]`)!;
}

function dialogEl(root: HTMLElement): HTMLDialogElement {
  return root.querySelector('dialog')!;
}

function openFromButton(fixture: ComponentFixture<TestHost>, root: HTMLElement): void {
  const opener = byTestId<HTMLButtonElement>(root, 'opener');
  opener.focus();
  opener.click();
  fixture.detectChanges();
}

function pressKey(target: HTMLElement, key: string, shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

describe('DialogComponent', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.body.style.removeProperty('overflow');
  });

  it('se abre como modal accesible, etiquetado por el título proyectado', () => {
    const { fixture, root } = setup();
    expect(dialogEl(root).open).toBe(false);

    openFromButton(fixture, root);

    const dialog = dialogEl(root);
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const labelledBy = dialog.getAttribute('aria-labelledby')!;
    expect(document.getElementById(labelledBy)!.contains(byTestId(root, 'title'))).toBe(true);
    expect(dialog.contains(byTestId(root, 'footer-action'))).toBe(true);
  });

  it('con Esc emite closed una vez, se cierra y devuelve el foco a quien lo abrió', () => {
    const { fixture, host, root } = setup();
    openFromButton(fixture, root);

    const cancel = new Event('cancel', { cancelable: true });
    dialogEl(root).dispatchEvent(cancel);
    fixture.detectChanges();

    expect(cancel.defaultPrevented).toBe(true);
    expect(host.closedCount).toBe(1);
    expect(dialogEl(root).open).toBe(false);
    expect(document.activeElement).toBe(byTestId(root, 'opener'));
  });

  it('el botón de cerrar, con nombre accesible, emite closed y devuelve el foco', () => {
    const { fixture, host, root } = setup();
    openFromButton(fixture, root);

    const close = byTestId<HTMLButtonElement>(root, 'dialog-close');
    expect(close.getAttribute('aria-label')).toBeTruthy();
    close.click();
    fixture.detectChanges();

    expect(host.closedCount).toBe(1);
    expect(dialogEl(root).open).toBe(false);
    expect(document.activeElement).toBe(byTestId(root, 'opener'));
  });

  it('al abrirse mueve el foco dentro del diálogo', () => {
    const { fixture, root } = setup();
    openFromButton(fixture, root);

    expect(dialogEl(root).contains(document.activeElement)).toBe(true);
  });

  it('al abrirse enfoca el primer control del contenedor marcado y muestra el contenido desde el principio', () => {
    polyfillDialog();
    const fixture = TestBed.createComponent(MarkedHost);
    const root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    fixture.detectChanges();
    expect(document.activeElement).toBe(byTestId(root, 'marked-field'));

    const scroller = byTestId(root, 'text').parentElement!;
    scroller.scrollTop = 80;
    fixture.componentInstance.open.set(false);
    fixture.detectChanges();
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    expect(scroller.scrollTop).toBe(0);
  });

  it('atrapa el foco: Tab en el último elemento vuelve al primero y Shift+Tab en el primero va al último', () => {
    const { fixture, root } = setup();
    openFromButton(fixture, root);
    const dialog = dialogEl(root);
    const focusables = Array.from(dialog.querySelectorAll<HTMLElement>('button, input'));
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;

    last.focus();
    const forward = pressKey(last, 'Tab');
    expect(forward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);

    const backward = pressKey(first, 'Tab', true);
    expect(backward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
  });

  it('no intercepta Tab entre elementos intermedios', () => {
    const { fixture, root } = setup();
    openFromButton(fixture, root);
    const middle = byTestId(root, 'first-field');

    middle.focus();
    expect(pressKey(middle, 'Tab').defaultPrevented).toBe(false);
  });

  it('si no es descartable, Esc no lo cierra y no muestra botón de cerrar', () => {
    const { fixture, host, root } = setup();
    host.dismissible.set(false);
    openFromButton(fixture, root);

    const cancel = new Event('cancel', { cancelable: true });
    dialogEl(root).dispatchEvent(cancel);
    fixture.detectChanges();

    expect(cancel.defaultPrevented).toBe(true);
    expect(host.closedCount).toBe(0);
    expect(dialogEl(root).open).toBe(true);
    expect(byTestId(root, 'dialog-close')).toBeNull();
  });

  it('un clic en el fondo lo cierra y un clic en el contenido no', () => {
    const { fixture, host, root } = setup();
    openFromButton(fixture, root);

    byTestId(root, 'first-field').click();
    fixture.detectChanges();
    expect(host.closedCount).toBe(0);

    dialogEl(root).click();
    fixture.detectChanges();
    expect(host.closedCount).toBe(1);
    expect(dialogEl(root).open).toBe(false);
  });

  it('bloquea el scroll de la página mientras está abierto y lo restaura al cerrarse', () => {
    const { fixture, host, root } = setup();
    document.body.style.overflow = 'auto';
    openFromButton(fixture, root);
    expect(document.body.style.overflow).toBe('hidden');

    host.onClosed();
    fixture.detectChanges();
    expect(document.body.style.overflow).toBe('auto');
  });

  it.each([
    ['lower', 'upper'],
    ['upper', 'lower'],
  ] as const)('con dos abiertos, cerrar primero %s mantiene el bloqueo hasta cerrar %s', (first, last) => {
    polyfillDialog();
    document.body.style.overflow = 'auto';
    const fixture = TestBed.createComponent(StackedHost);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    host.upper.set(true);
    fixture.detectChanges();

    host[first].set(false);
    fixture.detectChanges();
    expect(document.body.style.overflow).toBe('hidden');

    host[last].set(false);
    fixture.detectChanges();
    expect(document.body.style.overflow).toBe('auto');
  });

  it('si el padre lo destruye abierto, devuelve el foco y restaura el scroll', () => {
    polyfillDialog();
    const fixture = TestBed.createComponent(ConditionalHost);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    const opener = byTestId<HTMLButtonElement>(root, 'opener');
    opener.focus();
    opener.click();
    fixture.detectChanges();
    expect(dialogEl(root).contains(document.activeElement)).toBe(true);

    fixture.componentInstance.shown.set(false);
    fixture.detectChanges();

    expect(dialogEl(root)).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(document.body.style.overflow).toBe('');
  });

  it('si el navegador lo cierra por su cuenta, avisa con closed; si no es descartable, lo reabre', () => {
    const { fixture, host, root } = setup();
    openFromButton(fixture, root);
    dialogEl(root).close();
    fixture.detectChanges();
    expect(host.closedCount).toBe(1);
    expect(dialogEl(root).open).toBe(false);
    expect(document.activeElement).toBe(byTestId(root, 'opener'));

    host.dismissible.set(false);
    openFromButton(fixture, root);
    dialogEl(root).close();
    fixture.detectChanges();
    expect(host.closedCount).toBe(1);
    expect(dialogEl(root).open).toBe(true);
  });

  describe('si el control enfocado deja de estar disponible', () => {
    async function setupBusy() {
      polyfillDialog();
      const fixture = TestBed.createComponent(BusyHost);
      document.body.appendChild(fixture.nativeElement);
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      const [outer, nested] = Array.from(root.querySelectorAll('dialog'));
      byTestId(root, 'action').focus();
      return { fixture, host: fixture.componentInstance, root, outer: outer!, nested: nested! };
    }

    it('conserva el foco en el diálogo mientras está deshabilitado y lo devuelve al habilitarse', async () => {
      const { fixture, host, root, outer } = await setupBusy();

      host.busy.set(true);
      await fixture.whenStable();
      expect(document.activeElement).toBe(outer);

      host.busy.set(false);
      await fixture.whenStable();
      expect(document.activeElement).toBe(byTestId(root, 'action'));
    });

    it('si desaparece, deja el foco en el diálogo', async () => {
      const { fixture, host, outer } = await setupBusy();

      host.removed.set(true);
      await fixture.whenStable();

      expect(document.activeElement).toBe(outer);
    });

    it('no quita el foco a quien ya lo movió', async () => {
      const { fixture, host, root } = await setupBusy();
      host.busy.set(true);
      await fixture.whenStable();
      expect(isFocusLost()).toBe(true);

      byTestId(root, 'reason').focus();
      host.busy.set(false);
      await fixture.whenStable();

      expect(document.activeElement).toBe(byTestId(root, 'reason'));
    });

    it('no quita el foco a un diálogo anidado y lo recupera cuando este se cierra', async () => {
      const { fixture, host, root, outer, nested } = await setupBusy();
      host.nestedOpen.set(true);
      await fixture.whenStable();
      expect(document.activeElement).toBe(byTestId(root, 'nested-action'));

      host.busy.set(true);
      await fixture.whenStable();
      expect(document.activeElement).toBe(byTestId(root, 'nested-action'));

      host.nestedBusy.set(true);
      await fixture.whenStable();
      expect(document.activeElement).toBe(nested);

      host.nestedOpen.set(false);
      await fixture.whenStable();
      expect(document.activeElement).toBe(outer);
    });
  });
});
