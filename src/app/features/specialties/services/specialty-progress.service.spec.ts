import { TestBed } from '@angular/core/testing';

import type { Specialty, SpecialtyBranchCode } from '../specialty.models';
import { SpecialtyProgressService, progressStorageKey } from './specialty-progress.service';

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
function reload(): SpecialtyProgressService {
  TestBed.resetTestingModule();
  return TestBed.inject(SpecialtyProgressService);
}

/** Cambio hecho en otra pestaña: el valor ya está guardado cuando llega el evento. */
function changeInOtherTab(key: string, value: string | null): void {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  window.dispatchEvent(new StorageEvent('storage', { key, newValue: value }));
}

const marks = (progress: SpecialtyProgressService, specialty: Specialty) =>
  [...progress.markedIds(specialty)].sort();

describe('SpecialtyProgressService', () => {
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

  describe('al cambiar la edición de los requisitos', () => {
    const FIRST = card('CUBS', 'cubs-fotografo', ['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    /** `c` y `a` cambian de lugar, `b` se sustituye por `b2`, `d` se retira y `h` se agrega. */
    const SECOND = card('CUBS', 'cubs-fotografo', ['c', 'a', 'b2', 'e', 'f', 'g', 'h']);

    function markInFirst(...ids: string[]): void {
      const progress = reload();
      for (const id of ids) progress.setMark(FIRST, id, true);
    }

    function failWrites() {
      return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      });
    }

    it('reordenar o corregir textos conserva las marcas y no avisa', () => {
      markInFirst('a', 'b', 'c', 'd', 'e');
      const corrected: Specialty = {
        ...FIRST,
        requirements: [...FIRST.requirements]
          .reverse()
          .map((requirement) => ({ ...requirement, text: `${requirement.text} corregido` })),
      };
      const progress = reload();
      expect(marks(progress, corrected)).toEqual(['a', 'b', 'c', 'd', 'e']);
      expect(progress.pendingUpdate(corrected)).toBeNull();
    });

    it('cuenta solo los requisitos vigentes aunque la ficha no se haya abierto', () => {
      markInFirst('a', 'b', 'c', 'd', 'e');
      const progress = reload();
      expect(progress.summary(SECOND)).toEqual({ marked: 3, total: 7, state: 'in-progress' });
      expect(progress.pendingUpdate(SECOND)).toEqual({ added: 2, removed: 2 });
    });

    it('recalcula el estado cuando se agrega o se retira lo que faltaba', () => {
      const partial = card('SCOUTS', 'scouts-fotografo', ['camara', 'fotos', 'album']);
      reload().setMark(SCOUTS, 'camara', true);
      reload().setMark(SCOUTS, 'fotos', true);
      expect(reload().summary(partial).state).toBe('in-progress');

      const shorter = card('SCOUTS', 'scouts-fotografo', ['camara']);
      expect(reload().summary(shorter)).toEqual({ marked: 1, total: 1, state: 'all-marked' });
    });

    it('sin marcas previas no hay nada que avisar', () => {
      markInFirst('a');
      reload().setMark(FIRST, 'a', false);
      expect(reload().pendingUpdate(SECOND)).toBeNull();
    });

    it('marcar, desmarcar o recargar no da el aviso por visto', () => {
      markInFirst('a', 'b');
      const progress = reload();
      progress.setMark(SECOND, 'h', true);
      progress.setMark(SECOND, 'h', false);
      progress.setMark(SECOND, 'a', false);
      expect(progress.pendingUpdate(SECOND)).toEqual({ added: 2, removed: 2 });
      const reopened = reload();
      expect(reopened.pendingUpdate(SECOND)).toEqual({ added: 2, removed: 2 });
      expect(reopened.summary(SECOND).state).toBe('not-started');
    });

    it('dado por visto no vuelve, descarta lo retirado y conserva lo vigente', () => {
      markInFirst('a', 'b', 'c', 'd', 'e');
      const progress = reload();
      progress.setMark(SECOND, 'h', true);
      progress.acknowledgeUpdate(SECOND);
      expect(progress.pendingUpdate(SECOND)).toBeNull();

      const reopened = reload();
      expect(reopened.pendingUpdate(SECOND)).toBeNull();
      expect(marks(reopened, SECOND)).toEqual(['a', 'c', 'e', 'h']);
      expect(marks(reopened, FIRST)).toEqual(['a', 'c', 'e']);
    });

    it('avisa aunque se hayan retirado todas las marcas y, una vez visto, no guarda nada', () => {
      markInFirst('b', 'd');
      const progress = reload();
      expect(progress.summary(SECOND).state).toBe('not-started');
      expect(progress.pendingUpdate(SECOND)).toEqual({ added: 2, removed: 2 });
      progress.acknowledgeUpdate(SECOND);
      expect(progress.pendingUpdate(SECOND)).toBeNull();
      expect(localStorage.getItem(progressStorageKey(SECOND))).toBeNull();
    });

    it('reiniciar la ficha también retira el aviso', () => {
      markInFirst('a');
      reload().reset(SECOND);
      expect(reload().pendingUpdate(SECOND)).toBeNull();
    });

    it('no toca la ficha homónima de otra rama', () => {
      markInFirst('a');
      reload().setMark(SCOUTS, 'camara', true);
      const before = localStorage.getItem(progressStorageKey(SCOUTS));
      const progress = reload();
      progress.acknowledgeUpdate(SECOND);
      expect(localStorage.getItem(progressStorageKey(SCOUTS))).toBe(before);
      expect(progress.pendingUpdate(SCOUTS)).toBeNull();
    });

    it('una pestaña con la edición anterior no borra las marcas de los requisitos nuevos', () => {
      markInFirst('a');
      const progress = reload();
      progress.acknowledgeUpdate(SECOND);
      progress.setMark(SECOND, 'h', true);
      reload().setMark(FIRST, 'g', true);
      expect(marks(reload(), SECOND)).toEqual(['a', 'g', 'h']);
      expect(reload().pendingUpdate(SECOND)).toBeNull();
    });

    it('si no se puede guardar, el aviso visto no reaparece hasta recargar', () => {
      markInFirst('a', 'b');
      const progress = reload();
      const full = failWrites();
      progress.acknowledgeUpdate(SECOND);
      progress.setMark(SECOND, 'h', true);
      expect(progress.pendingUpdate(SECOND)).toBeNull();
      expect(marks(progress, SECOND)).toEqual(['a', 'h']);
      full.mockRestore();
      expect(reload().pendingUpdate(SECOND)).toEqual({ added: 2, removed: 2 });
      expect(marks(reload(), SECOND)).toEqual(['a']);
    });

    it('con el almacenamiento bloqueado no avisa ni pierde lo guardado antes', () => {
      markInFirst('a', 'b');
      const blocked = vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
        throw new DOMException('Access is denied', 'SecurityError');
      });
      const progress = reload();
      expect(progress.pendingUpdate(SECOND)).toBeNull();
      progress.setMark(SECOND, 'h', true);
      expect(progress.pendingUpdate(SECOND)).toBeNull();
      expect(progress.summary(SECOND)).toEqual({ marked: 1, total: 7, state: 'in-progress' });

      blocked.mockRestore();
      const restored = reload();
      expect(marks(restored, SECOND)).toEqual(['a']);
      expect(restored.pendingUpdate(SECOND)).toEqual({ added: 2, removed: 2 });
    });
  });
});
