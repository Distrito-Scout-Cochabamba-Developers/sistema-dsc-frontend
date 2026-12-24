import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { SPECIALTIES_ROUTES } from './specialties.routes';

const LOBATOS = '/lobatos/fotografo';
const EXPLORADORES = '/exploradores/fotografo';

/** Abre una ficha con la aplicación recién iniciada, como tras recargar, y expone sus acciones. */
async function open(url: string) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideRouter(SPECIALTIES_ROUTES, withComponentInputBinding()),
      provideHttpClient(),
      provideHttpClientTesting(),
    ],
  });
  const harness = await RouterTestingHarness.create();
  const all = <T extends HTMLElement>(id: string) =>
    Array.from(harness.routeNativeElement!.querySelectorAll<T>(`[data-testid="${id}"]`));

  async function go(to: string): Promise<void> {
    await harness.navigateByUrl(to);
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(all('requirement').length).toBeGreaterThan(0);
    });
  }
  await go(url);

  const boxes = () => all<HTMLInputElement>('requirement-mark');
  return {
    all,
    go,
    boxes,
    marked: () => boxes().map((box) => box.checked),
    count: () => all('progress-count')[0]!.textContent!.match(/\d+/g)!.map(Number),
    toggle: (...positions: number[]) => {
      for (const position of positions) boxes()[position - 1]!.click();
      harness.detectChanges();
    },
    press: (id: string) => {
      all(id)[0]!.querySelector('button')!.click();
      harness.detectChanges();
    },
  };
}

describe('progreso personal en la ficha', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('cada casilla se nombra con el texto de su requisito', async () => {
    const page = await open(LOBATOS);
    const label = document.getElementById(page.boxes()[1]!.getAttribute('aria-labelledby')!);
    expect(label?.textContent).toContain('diez fotografías');
  });

  it('restaura cuatro de siete marcas en Lobatos sin tocar Exploradores ni llamar al servidor', async () => {
    const page = await open(LOBATOS);
    expect(page.count()).toEqual([0, 7]);
    page.toggle(1, 3, 4, 7);
    expect(page.count()).toEqual([4, 7]);
    TestBed.inject(HttpTestingController).verify();

    const reopened = await open(LOBATOS);
    expect(reopened.count()).toEqual([4, 7]);
    expect(reopened.marked()).toEqual([true, false, true, true, false, false, true]);
    await reopened.go(EXPLORADORES);
    expect(reopened.count()).toEqual([0, 6]);
  });

  it('celebra solo al poner la última marca y vuelve al estado parcial al quitarla', async () => {
    const page = await open(LOBATOS);
    page.toggle(1, 2, 3, 4, 5, 6);
    expect(page.all('completion-message')).toHaveLength(0);
    page.toggle(7);
    expect(page.all('completion-message')).toHaveLength(1);
    expect(page.all('completion-burst').length).toBeGreaterThan(0);
    expect(page.all('leader-invitation')).toHaveLength(0);

    const reopened = await open(LOBATOS);
    expect(reopened.all('completion-message')).toHaveLength(1);
    expect(reopened.all('completion-burst')).toHaveLength(0);

    reopened.toggle(2);
    expect(reopened.count()).toEqual([6, 7]);
    expect(reopened.all('completion-message')).toHaveLength(0);
    expect(reopened.all('leader-invitation')).toHaveLength(1);
  });

  it('cancelar el reinicio conserva todo y confirmarlo vacía solo la ficha actual', async () => {
    const page = await open(EXPLORADORES);
    page.toggle(1, 2);
    await page.go(LOBATOS);
    expect(page.all('progress-reset')).toHaveLength(0);
    page.toggle(1, 2, 3);

    page.press('progress-reset');
    page.press('progress-reset-cancel');
    expect(page.count()).toEqual([3, 7]);

    page.press('progress-reset');
    page.press('progress-reset-confirm');
    expect(page.count()).toEqual([0, 7]);
    expect(page.all('progress-reset')).toHaveLength(0);
    expect(document.activeElement).toBe(page.all('progress-count')[0]);

    const reopened = await open(LOBATOS);
    expect(reopened.count()).toEqual([0, 7]);
    await reopened.go(EXPLORADORES);
    expect(reopened.count()).toEqual([2, 6]);
  });

  it('con el almacenamiento bloqueado avisa y permite marcas temporales', async () => {
    const page = await open(LOBATOS);
    expect(page.all('progress-temporary')).toHaveLength(0);
    expect(page.all('progress-privacy')).toHaveLength(1);

    vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access is denied', 'SecurityError');
    });
    const blocked = await open(LOBATOS);
    expect(blocked.all('progress-temporary')).toHaveLength(1);
    expect(blocked.all('progress-privacy')).toHaveLength(0);
    blocked.toggle(1, 2);
    expect(blocked.count()).toEqual([2, 7]);
    expect((await open(LOBATOS)).count()).toEqual([0, 7]);
  });
});
