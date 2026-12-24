import { TestBed } from '@angular/core/testing';

import type { Specialty, SpecialtyBranchCode } from '../specialty.models';
import { SpecialtyProgress, progressStorageKey } from './specialty-progress';

function card(branch: SpecialtyBranchCode, id: string, requirementIds: string[]): Specialty {
  return {
    id,
    branch,
    slug: 'fotografo',
    name: 'Fotógrafo',
    category: 'arts-expression',
    badge: 'fotografo.svg',
    description: '',
    keywords: [],
    requirements: requirementIds.map((requirementId) => ({
      id: requirementId,
      text: requirementId,
    })),
  };
}

const CUBS = card('CUBS', 'cubs-fotografo', ['camara', 'fotos', 'album']);
const SCOUTS = card('SCOUTS', 'scouts-fotografo', ['camara', 'fotos']);

/** Servicio recién creado, como tras recargar la página. */
function reload(): SpecialtyProgress {
  TestBed.resetTestingModule();
  return TestBed.inject(SpecialtyProgress);
}

/** Cambio hecho en otra pestaña: el valor ya está guardado cuando llega el evento. */
function changeInOtherTab(key: string, value: string | null): void {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  window.dispatchEvent(new StorageEvent('storage', { key, newValue: value }));
}

const marks = (progress: SpecialtyProgress, specialty: Specialty) =>
  [...progress.markedIds(specialty)].sort();

describe('SpecialtyProgress', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('recupera las marcas al recargar, sin mezclar fichas homónimas', () => {
    const progress = reload();
    progress.setMark(CUBS, 'camara', true);
    progress.setMark(CUBS, 'album', true);

    const reopened = reload();
    expect(marks(reopened, CUBS)).toEqual(['album', 'camara']);
    expect(marks(reopened, SCOUTS)).toEqual([]);
  });

  it('distingue sin empezar, en progreso y todos marcados', () => {
    const progress = reload();
    expect(progress.summary(SCOUTS)).toEqual({ marked: 0, total: 2, state: 'not-started' });
    progress.setMark(SCOUTS, 'camara', true);
    expect(progress.summary(SCOUTS)).toEqual({ marked: 1, total: 2, state: 'in-progress' });
    progress.setMark(SCOUTS, 'fotos', true);
    expect(progress.summary(SCOUTS)).toEqual({ marked: 2, total: 2, state: 'all-marked' });
    progress.setMark(SCOUTS, 'camara', false);
    expect(progress.summary(SCOUTS)).toEqual({ marked: 1, total: 2, state: 'in-progress' });
  });

  it('guarda solo ids: la edición consultada y sus marcas', () => {
    reload().setMark(CUBS, 'fotos', true);
    expect(JSON.parse(localStorage.getItem(progressStorageKey(CUBS))!)).toEqual({
      version: 1,
      requirementIds: ['camara', 'fotos', 'album'],
      markedIds: ['fotos'],
    });
  });

  it('las marcas de requisitos que ya no existen no cuentan', () => {
    localStorage.setItem(
      progressStorageKey(SCOUTS),
      JSON.stringify({
        version: 1,
        requirementIds: ['camara', 'retirado'],
        markedIds: ['camara', 'retirado'],
      }),
    );
    const progress = reload();
    expect(marks(progress, SCOUTS)).toEqual(['camara']);
    expect(progress.summary(SCOUTS)).toEqual({ marked: 1, total: 2, state: 'in-progress' });
  });

  it('reiniciar vacía solo la ficha indicada', () => {
    const progress = reload();
    progress.setMark(CUBS, 'fotos', true);
    progress.setMark(SCOUTS, 'fotos', true);
    progress.reset(CUBS);
    expect(marks(progress, CUBS)).toEqual([]);

    const reopened = reload();
    expect(marks(reopened, CUBS)).toEqual([]);
    expect(marks(reopened, SCOUTS)).toEqual(['fotos']);
  });

  it.each([
    'no es json',
    'null',
    '[]',
    '{"version":1}',
    '{"version":1,"requirementIds":[],"markedIds":"camara"}',
    '{"version":99,"requirementIds":["camara"],"markedIds":["camara"]}',
  ])('con datos ilegibles (%s) empieza vacío y puede volver a guardar', (stored) => {
    localStorage.setItem(progressStorageKey(CUBS), stored);
    const progress = reload();
    expect(marks(progress, CUBS)).toEqual([]);
    progress.setMark(CUBS, 'fotos', true);
    expect(progress.isTemporary(CUBS)).toBe(false);
    expect(marks(reload(), CUBS)).toEqual(['fotos']);
  });

  it('con el almacenamiento bloqueado avisa desde el inicio y conserva las marcas en memoria', () => {
    vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access is denied', 'SecurityError');
    });
    const progress = reload();
    expect(progress.isTemporary(CUBS)).toBe(true);
    progress.setMark(CUBS, 'camara', true);
    progress.setMark(CUBS, 'fotos', true);
    progress.setMark(CUBS, 'camara', false);
    expect(marks(progress, CUBS)).toEqual(['fotos']);
    progress.reset(CUBS);
    expect(marks(progress, CUBS)).toEqual([]);
  });

  it('con el almacenamiento lleno la marca es temporal hasta que se pueda guardar', () => {
    const progress = reload();
    progress.setMark(CUBS, 'camara', true);
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    progress.setMark(CUBS, 'fotos', true);
    expect(marks(progress, CUBS)).toEqual(['camara', 'fotos']);
    expect(progress.isTemporary(CUBS)).toBe(true);
    expect(progress.isTemporary(SCOUTS)).toBe(false);

    full.mockRestore();
    progress.setMark(CUBS, 'album', true);
    expect(progress.isTemporary(CUBS)).toBe(false);
    expect(marks(reload(), CUBS)).toEqual(['album', 'camara', 'fotos']);
  });

  it('refleja los cambios de otra pestaña, incluido el borrado de los datos del sitio', () => {
    const progress = reload();
    const key = progressStorageKey(CUBS);
    changeInOtherTab(key, '{"version":1,"requirementIds":["camara"],"markedIds":["camara"]}');
    expect(marks(progress, CUBS)).toEqual(['camara']);
    changeInOtherTab(key, null);
    expect(marks(progress, CUBS)).toEqual([]);

    progress.setMark(CUBS, 'fotos', true);
    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(marks(progress, CUBS)).toEqual([]);
  });

  it('no pisa lo que otra pestaña guardó aunque su evento no haya llegado', () => {
    const progress = reload();
    progress.setMark(CUBS, 'camara', true);
    localStorage.setItem(
      progressStorageKey(CUBS),
      '{"version":1,"requirementIds":["camara","album"],"markedIds":["camara","album"]}',
    );
    progress.setMark(CUBS, 'fotos', true);
    expect(marks(progress, CUBS)).toEqual(['album', 'camara', 'fotos']);
  });
});
