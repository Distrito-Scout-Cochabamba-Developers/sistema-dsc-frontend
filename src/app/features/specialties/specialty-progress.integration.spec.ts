import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { progressStorageKey, type StoredProgress } from './services/specialty-progress.service';
import { preloadSpecialtyRoutes, routePage } from './specialties-routes.testing';
import { SPECIALTIES_ROUTES } from './specialties.routes';

const LOBATOS = '/lobatos/fotografo';
const EXPLORADORES = '/exploradores/fotografo';
const LEGACY_LOBATOS = 'dsc.especialidades.progreso.CUBS.cubs-fotografo';
const CURRENT_LOBATOS = progressStorageKey({ branch: 'CUBS', id: 'cubs-fotografo' });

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
  const page = routePage(() => harness);
  const { all } = page;
  const go = (to: string) => page.open(to, 'requirement');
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
  beforeAll(preloadSpecialtyRoutes, 30_000);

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

  it('«Entendido» con el aviso abierto no sobrescribe la edición aceptada en otra pestaña', async () => {
    const initial = await open(LOBATOS);
    initial.toggle(1);
    const saved = JSON.parse(localStorage.getItem(CURRENT_LOBATOS)!) as StoredProgress;
    localStorage.removeItem(CURRENT_LOBATOS);
    localStorage.setItem(
      LEGACY_LOBATOS,
      JSON.stringify({ version: 1, requirementIds: saved.markedIds, markedIds: saved.markedIds }),
    );
    const previous = await open(LOBATOS);
    expect(previous.all('requirements-update')).toHaveLength(1);

    // El usuario pulsa antes de que llegue el evento storage de la revisión posterior.
    const latest = JSON.stringify({
      ...saved,
      revision: saved.revision + 1,
      requirementIds: [...saved.requirementIds, 'h'],
      markedIds: [...saved.markedIds, 'h'],
    });
    localStorage.setItem(CURRENT_LOBATOS, latest);
    previous.press('requirements-update-dismiss');
    expect(previous.all('requirements-update')).toHaveLength(0);
    expect(previous.count()).toEqual([1, 7]);
    expect(localStorage.getItem(CURRENT_LOBATOS)).toBe(latest);
    expect((await open(LOBATOS)).all('requirements-update')).toHaveLength(0);
  });

  it('avisa del cambio de requisitos hasta darlo por leído, sin perder las marcas vigentes', async () => {
    const first = await open(LOBATOS);
    first.toggle(1, 3, 4, 5, 7);
    const stored = JSON.parse(localStorage.getItem(CURRENT_LOBATOS)!) as StoredProgress;
    const [replaced, added] = [stored.requirementIds[2], stored.requirementIds[5]];
    const toPrevious = (ids: readonly string[]) =>
      ids.map((id) => (id === replaced ? 'sustituido' : id)).filter((id) => id !== added);
    const previous = JSON.stringify({
      version: 1,
      requirementIds: [...toPrevious(stored.requirementIds), 'retirado'],
      markedIds: toPrevious(stored.markedIds),
    });
    localStorage.removeItem(CURRENT_LOBATOS);
    localStorage.setItem(LEGACY_LOBATOS, previous);

    const page = await open(LOBATOS);
    expect(page.all('requirements-update')).toHaveLength(1);
    expect(page.marked()).toEqual([true, false, false, true, true, false, true]);
    expect(page.count()).toEqual([4, 7]);
    expect(page.all('requirements-added')[0]!.textContent).toMatch(/\b2\b/);
    expect(page.all('requirements-removed')[0]!.textContent).toMatch(/\b2\b/);
    await page.go(EXPLORADORES);
    expect(page.all('requirements-update')).toHaveLength(0);

    const reopened = await open(LOBATOS);
    reopened.toggle(3);
    expect(localStorage.getItem(LEGACY_LOBATOS)).toBeNull();
    expect(reopened.all('requirements-update')).toHaveLength(1);
    reopened.press('requirements-update-dismiss');
    expect(reopened.all('requirements-update')).toHaveLength(0);
    expect(document.activeElement).toBe(reopened.all('progress-count')[0]);
    TestBed.inject(HttpTestingController).verify();

    const last = await open(LOBATOS);
    expect(last.all('requirements-update')).toHaveLength(0);
    expect(last.count()).toEqual([5, 7]);
  });

  it('una pestaña v1 no pisa las marcas migradas ni revive el progreso tras reiniciar', async () => {
    const seed = await open(LOBATOS);
    seed.toggle(1, 2);
    const saved = JSON.parse(localStorage.getItem(CURRENT_LOBATOS)!) as StoredProgress;
    localStorage.removeItem(CURRENT_LOBATOS);
    const legacyRecord = JSON.stringify({
      version: 1,
      requirementIds: saved.requirementIds,
      markedIds: [saved.markedIds[0]!],
    });
    localStorage.setItem(LEGACY_LOBATOS, legacyRecord);

    const page = await open(LOBATOS);
    expect(page.count()).toEqual([1, 7]);
    page.toggle(3);
    expect(page.count()).toEqual([2, 7]);
    expect(localStorage.getItem(LEGACY_LOBATOS)).toBeNull();

    // La pestaña v1 ya desplegada vuelve a guardar solo su última marca en la clave legada.
    localStorage.setItem(LEGACY_LOBATOS, legacyRecord);
    window.dispatchEvent(
      new StorageEvent('storage', { key: LEGACY_LOBATOS, newValue: legacyRecord }),
    );
    expect(page.count()).toEqual([2, 7]);
    expect((await open(LOBATOS)).count()).toEqual([2, 7]);

    const afterReopen = await open(LOBATOS);
    afterReopen.press('progress-reset');
    afterReopen.press('progress-reset-confirm');
    expect(afterReopen.count()).toEqual([0, 7]);
    expect(localStorage.getItem(LEGACY_LOBATOS)).toBeNull();

    localStorage.setItem(LEGACY_LOBATOS, legacyRecord);
    window.dispatchEvent(
      new StorageEvent('storage', { key: LEGACY_LOBATOS, newValue: legacyRecord }),
    );
    expect(afterReopen.count()).toEqual([0, 7]);
    expect((await open(LOBATOS)).count()).toEqual([0, 7]);
  });
});
