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

  function toastElements(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="toast"]'));
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ToastContainer] });
    fixture = TestBed.createComponent(ToastContainer);
    root = fixture.nativeElement as HTMLElement;
  });

  it('mantiene una región aria-live presente aunque no haya toasts', async () => {
    await render([]);

    expect(region().getAttribute('aria-live')).toBe('polite');
    expect(region().getAttribute('role')).toBe('status');
    expect(toastElements()).toEqual([]);
  });

  it('apila los toasts en el orden recibido dentro de la región anunciada', async () => {
    await render([
      { id: 1, kind: 'success', message: 'Lista guardada' },
      { id: 2, kind: 'error', message: 'No se pudo guardar' },
      { id: 3, kind: 'info', message: 'Sesión sincronizada' },
    ]);

    const toasts = toastElements();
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

    toastElements()[1]!.querySelector<HTMLButtonElement>('[data-testid="toast-close"] button')!.click();

    expect(dismissed).toEqual([9]);
  });

  it('el botón de cierre tiene nombre accesible', async () => {
    await render([{ id: 1, kind: 'error', message: 'Falló' }]);

    const close = toastElements()[0]!.querySelector<HTMLButtonElement>('[data-testid="toast-close"] button')!;
    expect(close.getAttribute('aria-label')).toBeTruthy();
  });
});
