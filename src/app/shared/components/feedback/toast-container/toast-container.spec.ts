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
});
