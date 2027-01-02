import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ToastContainer, ToastItem } from './toast-container';

describe('ToastContainer', () => {
  let fixture: ComponentFixture<ToastContainer>;
  let root: HTMLElement;

  async function render(toasts: readonly ToastItem[]): Promise<void> {
    fixture.componentRef.setInput('toasts', toasts);
    await fixture.whenStable();
  }

  function region(): HTMLElement {
    return root.querySelector<HTMLElement>('[data-testid="toast-region"]')!;
  }

  function liveRegions(): HTMLElement[] {
    return Array.from(region().querySelectorAll<HTMLElement>('[role="status"], [role="alert"]'));
  }

  function toastElements(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="toast"]'));
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ToastContainer] });
    fixture = TestBed.createComponent(ToastContainer);
    root = fixture.nativeElement as HTMLElement;
  });

  it('mantiene presentes la región de estado y la de alerta aunque no haya toasts', async () => {
    await render([]);

    expect(liveRegions()).toHaveLength(2);
    expect(region().querySelector('[role="status"]')).not.toBeNull();
    expect(region().querySelector('[role="alert"]')).not.toBeNull();
    expect(toastElements()).toEqual([]);
  });

  it('anuncia cada toast una sola vez: los errores con urgencia y el resto sin interrumpir', async () => {
    await render([]);
    const before = liveRegions();
    await render([
      { id: 1, kind: 'success', message: 'Lista guardada' },
      { id: 2, kind: 'error', message: 'No se pudo guardar' },
      { id: 3, kind: 'info', message: 'Sesión sincronizada' },
    ]);

    expect(liveRegions()).toEqual(before);
    const roles = toastElements().map((toast) => [
      toast.dataset['kind'],
      liveRegions().filter((live) => live.contains(toast)).map((live) => live.getAttribute('role')),
    ]);
    expect(Object.fromEntries(roles)).toEqual({ success: ['status'], info: ['status'], error: ['alert'] });
  });

  it('un toast nuevo no vuelve a anunciar los que ya estaban en su región', async () => {
    await render([]);

    expect(liveRegions().map((live) => live.getAttribute('aria-atomic'))).toEqual(['false', 'false']);
  });

  it('apila los toasts en el orden recibido aunque se anuncien en regiones distintas', async () => {
    await render([
      { id: 1, kind: 'success', message: 'Lista guardada' },
      { id: 2, kind: 'error', message: 'No se pudo guardar' },
      { id: 3, kind: 'info', message: 'Sesión sincronizada' },
    ]);

    const toasts = toastElements().sort((a, b) => Number(a.style.order) - Number(b.style.order));
    expect(toasts.map((toast) => toast.getAttribute('data-kind'))).toEqual(['success', 'error', 'info']);
    expect(toasts.map((toast) => toast.querySelector('[data-testid="toast-message"]')?.textContent?.trim())).toEqual([
      'Lista guardada',
      'No se pudo guardar',
      'Sesión sincronizada',
    ]);
    expect(toasts.every((toast) => region().contains(toast))).toBe(true);
  });

  it('emite dismissed con el id del toast cuyo botón de cierre se pulsa', async () => {
    const dismissed: number[] = [];
    fixture.componentInstance.dismissed.subscribe((id) => dismissed.push(id));
    await render([
      { id: 7, kind: 'success', message: 'Primero' },
      { id: 9, kind: 'info', message: 'Segundo' },
    ]);

    toastElements()
      .find((toast) => toast.dataset['kind'] === 'info')!
      .querySelector<HTMLButtonElement>('[data-testid="toast-close"] button')!.click();

    expect(dismissed).toEqual([9]);
  });

  it('el botón de cierre tiene nombre accesible', async () => {
    await render([{ id: 1, kind: 'error', message: 'Falló' }]);

    const close = toastElements()[0]!.querySelector<HTMLButtonElement>('[data-testid="toast-close"] button')!;
    expect(close.getAttribute('aria-label')).toBeTruthy();
  });

  describe('con el puntero o el foco encima', () => {
    const TOASTS: readonly ToastItem[] = [
      { id: 1, kind: 'success', message: 'Lista guardada' },
      { id: 2, kind: 'info', message: 'Sesión sincronizada' },
    ];
    let held: boolean[];
    let origin: HTMLButtonElement;
    let main: HTMLElement;

    function closeButton(index: number): HTMLButtonElement {
      return toastElements()[index]!.querySelector<HTMLButtonElement>('[data-testid="toast-close"] button')!;
    }

    beforeEach(async () => {
      held = [];
      fixture.componentInstance.heldChange.subscribe((value) => held.push(value));
      origin = document.createElement('button');
      main = document.createElement('main');
      main.tabIndex = -1;
      document.body.append(main, origin, root);
      await render(TOASTS);
    });

    afterEach(() => {
      origin.remove();
      main.remove();
    });

    it('avisa al entrar y al salir el puntero', async () => {
      toastElements()[0]!.dispatchEvent(new Event('pointerenter'));
      await fixture.whenStable();
      expect(held).toEqual([true]);

      toastElements()[0]!.dispatchEvent(new Event('pointerleave'));
      await fixture.whenStable();
      expect(held).toEqual([true, false]);
    });

    it('avisa al entrar y al salir el foco, aunque el puntero ya no esté', async () => {
      closeButton(0).focus();
      toastElements()[0]!.dispatchEvent(new Event('pointerenter'));
      toastElements()[0]!.dispatchEvent(new Event('pointerleave'));
      await fixture.whenStable();
      expect(held).toEqual([true]);

      origin.focus();
      await fixture.whenStable();
      expect(held).toEqual([true, false]);
    });

    it('deja de retener cuando desaparece el toast que tenía el puntero', async () => {
      toastElements()[0]!.dispatchEvent(new Event('pointerenter'));
      await fixture.whenStable();

      await render(TOASTS.slice(1));

      expect(held).toEqual([true, false]);
    });

    it('al cerrar un toast con el foco dentro, lo devuelve a donde estaba', async () => {
      origin.focus();
      closeButton(0).focus();
      closeButton(1).focus();

      closeButton(1).click();
      await render(TOASTS.slice(0, 1));

      expect(document.activeElement).toBe(origin);
    });

    it('si donde estaba el foco ya no existe, lo lleva al contenido principal', async () => {
      origin.focus();
      closeButton(0).focus();
      origin.remove();

      closeButton(0).click();
      await render(TOASTS.slice(1));

      expect(document.activeElement).toBe(main);
    });
  });
});
