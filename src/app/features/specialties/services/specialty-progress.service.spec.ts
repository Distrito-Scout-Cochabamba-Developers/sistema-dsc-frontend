import { DestroyRef, Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { Specialty, SpecialtyBranchCode } from '../specialty.models';
import {
  SPECIALTY_REVISION,
  SpecialtyProgressService,
  progressStorageKey,
} from './specialty-progress.service';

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

/** Clave literal del cliente ya desplegado; no depende de la que use la versión nueva. */
const legacyKey = ({ branch, id }: Specialty) => `dsc.especialidades.progreso.${branch}.${id}`;
const OLD_CUBS = card('CUBS', 'cubs-fotografo', ['camara', 'fotos']);
const legacy = '{"version":1,"requirementIds":["camara","fotos"],"markedIds":["camara"]}';

/**
 * Réplica del cliente v1 ya desplegado (`HEAD`): solo lee y escribe la clave legada con
 * `version: 1`, interpreta cualquier otro formato como vacío y emite el evento `storage`.
 */
const deployedV1 = (() => {
  interface LegacyStored {
    version: 1;
    requirementIds: string[];
    markedIds: string[];
  }
  const isStrings = (value: unknown): value is string[] =>
    Array.isArray(value) && value.every((item) => typeof item === 'string');
  const read = (specialty: Specialty): LegacyStored | undefined => {
    const raw = localStorage.getItem(legacyKey(specialty));
    if (!raw) return undefined;
    try {
      const { version, requirementIds, markedIds } = (JSON.parse(raw) ?? {}) as Partial<
        Record<keyof LegacyStored, unknown>
      >;
      return version === 1 && isStrings(requirementIds) && isStrings(markedIds)
        ? { version, requirementIds, markedIds }
        : undefined;
    } catch {
      return undefined;
    }
  };
  const hasPending = (stored: LegacyStored | undefined, specialty: Specialty): boolean => {
    if (!stored) return false;
    const known = new Set(stored.requirementIds);
    const current = new Set(specialty.requirements.map(({ id }) => id));
    return [...current].some((id) => !known.has(id)) || [...known].some((id) => !current.has(id));
  };
  const write = (specialty: Specialty, progress: LegacyStored | undefined): void =>
    changeInOtherTab(legacyKey(specialty), progress ? JSON.stringify(progress) : null);

  return {
    setMark(specialty: Specialty, requirementId: string, marked: boolean): void {
      const stored = read(specialty);
      const markedIds = new Set(stored?.markedIds);
      if (marked) markedIds.add(requirementId);
      else markedIds.delete(requirementId);
      const keep = markedIds.size > 0 || hasPending(stored, specialty);
      const requirementIds = stored?.requirementIds ?? specialty.requirements.map(({ id }) => id);
      write(
        specialty,
        keep ? { version: 1, requirementIds, markedIds: [...markedIds] } : undefined,
      );
    },
    acknowledgeUpdate(specialty: Specialty): void {
      const stored = read(specialty);
      const marked = new Set(stored?.markedIds);
      const requirementIds = specialty.requirements.map(({ id }) => id);
      const markedIds = requirementIds.filter((id) => marked.has(id));
      write(specialty, markedIds.length ? { version: 1, requirementIds, markedIds } : undefined);
    },
    reset(specialty: Specialty): void {
      write(specialty, undefined);
    },
  };
})();

/** Servicio recién creado, como tras recargar la página. */
function reload(revision = 2): SpecialtyProgressService {
  TestBed.resetTestingModule();
  TestBed.overrideProvider(SPECIALTY_REVISION, { useValue: () => revision });
  return TestBed.inject(SpecialtyProgressService);
}

/** Otro contexto de aplicación que comparte localStorage, pero tiene su propia revisión y memoria. */
function tab(revision: number): SpecialtyProgressService {
  const injector = Injector.create({
    providers: [
      SpecialtyProgressService,
      { provide: SPECIALTY_REVISION, useValue: () => revision },
    ],
  });
  TestBed.inject(DestroyRef).onDestroy(() => injector.destroy());
  return injector.get(SpecialtyProgressService);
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

  it('guarda el formato, la revisión de contenido y solo los ids de requisitos y marcas', () => {
    reload(3).setMark(CUBS, 'fotos', true);
    expect(JSON.parse(localStorage.getItem(progressStorageKey(CUBS))!)).toEqual({
      version: 2,
      revision: 3,
      requirementIds: ['camara', 'fotos', 'album'],
      markedIds: ['fotos'],
    });
  });

  it('recupera el formato inicial y solo lo migra al guardar', () => {
    localStorage.setItem(legacyKey(CUBS), legacy);
    const progress = reload(3);
    expect(marks(progress, CUBS)).toEqual(['camara']);
    expect(localStorage.getItem(legacyKey(CUBS))).toBe(legacy);
    expect(localStorage.getItem(progressStorageKey(CUBS))).toBeNull();
    progress.setMark(CUBS, 'album', true);
    expect(localStorage.getItem(legacyKey(CUBS))).toBeNull();
    expect(progress.pendingUpdate(CUBS)).toEqual({ added: 1, removed: 0 });
    progress.acknowledgeUpdate(CUBS);
    expect(marks(reload(3), CUBS)).toEqual(['album', 'camara']);
    expect(JSON.parse(localStorage.getItem(progressStorageKey(CUBS))!)).toMatchObject({
      version: 2,
      revision: 3,
    });
  });

  it('una pestaña desplegada v1 no sobrescribe las marcas migradas ni las creadas en v2', () => {
    deployedV1.setMark(OLD_CUBS, 'camara', true);
    const current = reload();
    current.acknowledgeUpdate(CUBS);
    current.setMark(CUBS, 'album', true);
    const saved = localStorage.getItem(progressStorageKey(CUBS));

    // La pestaña ya desplegada no ve la clave v2: al marcar guarda solo su última marca en v1.
    deployedV1.setMark(OLD_CUBS, 'fotos', true);
    expect(marks(current, CUBS)).toEqual(['album', 'camara']);
    expect(localStorage.getItem(progressStorageKey(CUBS))).toBe(saved);
    deployedV1.acknowledgeUpdate(OLD_CUBS);
    expect(marks(current, CUBS)).toEqual(['album', 'camara']);
    expect(localStorage.getItem(progressStorageKey(CUBS))).toBe(saved);

    const reopened = reload();
    expect(marks(reopened, CUBS)).toEqual(['album', 'camara']);
    expect(reopened.pendingUpdate(CUBS)).toBeNull();
    deployedV1.reset(OLD_CUBS);
    expect(marks(reopened, CUBS)).toEqual(['album', 'camara']);
    deployedV1.setMark(OLD_CUBS, 'fotos', true);
    reopened.setMark(CUBS, 'fotos', true);
    expect(localStorage.getItem(legacyKey(CUBS))).toBeNull();
    expect(marks(reload(), CUBS)).toEqual(['album', 'camara', 'fotos']);

    // También protege fichas que nunca existieron en v1.
    reopened.setMark(SCOUTS, 'camara', true);
    deployedV1.setMark(SCOUTS, 'fotos', true);
    expect(marks(reopened, SCOUTS)).toEqual(['camara']);
    expect(marks(reload(), SCOUTS)).toEqual(['camara']);
  });

  it('antes de migrar sincroniza cambios de una pestaña v1 y los conserva al guardar en v2', () => {
    deployedV1.setMark(OLD_CUBS, 'camara', true);
    const current = reload();
    expect(marks(current, CUBS)).toEqual(['camara']);
    expect(localStorage.getItem(progressStorageKey(CUBS))).toBeNull();

    deployedV1.setMark(OLD_CUBS, 'fotos', true);
    expect(marks(current, CUBS)).toEqual(['camara', 'fotos']);
    expect(localStorage.getItem(progressStorageKey(CUBS))).toBeNull();

    current.setMark(CUBS, 'album', true);
    expect(localStorage.getItem(legacyKey(CUBS))).toBeNull();
    expect(marks(reload(), CUBS)).toEqual(['album', 'camara', 'fotos']);
  });

  it.each(['reiniciar', 'desmarcar', 'desmarcar tras migrar', 'retirar'])(
    'no recupera datos v1 tras %s la última marca, aunque una pestaña antigua vuelva a escribir',
    (action) => {
      localStorage.setItem(legacyKey(SCOUTS), legacy);
      localStorage.setItem(legacyKey(CUBS), legacy);
      const progress = reload();
      if (action === 'reiniciar') progress.reset(SCOUTS);
      if (action === 'desmarcar') progress.setMark(SCOUTS, 'camara', false);
      if (action === 'desmarcar tras migrar') {
        progress.setMark(SCOUTS, 'fotos', true);
        progress.setMark(SCOUTS, 'camara', false);
        progress.setMark(SCOUTS, 'fotos', false);
      }
      if (action === 'retirar') {
        progress.acknowledgeUpdate(card('SCOUTS', SCOUTS.id, ['fotos']));
      }
      expect(localStorage.getItem(legacyKey(SCOUTS))).toBeNull();
      deployedV1.setMark(SCOUTS, 'camara', true);
      expect(marks(progress, SCOUTS)).toEqual([]);
      const reopened = reload();
      expect(marks(reopened, SCOUTS)).toEqual([]);
      expect(reopened.pendingUpdate(SCOUTS)).toBeNull();
      expect(marks(reopened, CUBS)).toEqual(['camara']);
      reopened.setMark(SCOUTS, 'fotos', true);
      expect(localStorage.getItem(legacyKey(SCOUTS))).toBeNull();
      expect(marks(reload(), SCOUTS)).toEqual(['fotos']);
    },
  );

  it('conserva el original v1 si no se puede guardar la migración', () => {
    localStorage.setItem(legacyKey(CUBS), legacy);
    const progress = reload();
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    progress.setMark(CUBS, 'album', true);
    expect(progress.isTemporary(CUBS)).toBe(true);
    expect(marks(progress, CUBS)).toEqual(['album', 'camara']);
    expect(localStorage.getItem(legacyKey(CUBS))).toBe(legacy);
    expect(marks(reload(), CUBS)).toEqual(['camara']);

    // Un evento legado mientras hay cambios temporales no borra lo marcado en memoria.
    full.mockRestore();
    deployedV1.setMark(OLD_CUBS, 'fotos', true);
    expect(marks(progress, CUBS)).toEqual(['album', 'camara']);
    progress.setMark(CUBS, 'fotos', true);
    expect(progress.isTemporary(CUBS)).toBe(false);
    expect(localStorage.getItem(legacyKey(CUBS))).toBeNull();
    expect(marks(reload(), CUBS)).toEqual(['album', 'camara', 'fotos']);
  });

  it('las marcas de requisitos que ya no existen no cuentan', () => {
    localStorage.setItem(
      legacyKey(SCOUTS),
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
    [progressStorageKey(CUBS), 'no es json'],
    [progressStorageKey(CUBS), 'null'],
    [progressStorageKey(CUBS), '[]'],
    [legacyKey(CUBS), '{"version":1}'],
    [legacyKey(CUBS), '{"version":1,"requirementIds":[],"markedIds":"camara"}'],
    [
      legacyKey(CUBS),
      '{"version":2,"revision":1,"requirementIds":["camara"],"markedIds":["camara"]}',
    ],
    [progressStorageKey(CUBS), '{"version":1,"requirementIds":["camara"],"markedIds":["camara"]}'],
    [progressStorageKey(CUBS), '{"version":2,"requirementIds":["camara"],"markedIds":["camara"]}'],
    [
      progressStorageKey(CUBS),
      '{"version":2,"revision":0,"requirementIds":["camara"],"markedIds":["camara"]}',
    ],
    [progressStorageKey(CUBS), '{"version":99,"requirementIds":["camara"],"markedIds":["camara"]}'],
  ])('con datos ilegibles en %s (%s) empieza vacío y puede volver a guardar', (key, stored) => {
    localStorage.setItem(key, stored);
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
    deployedV1.setMark(OLD_CUBS, 'camara', true);
    expect(marks(progress, CUBS)).toEqual(['camara']);
    deployedV1.reset(OLD_CUBS);
    expect(marks(progress, CUBS)).toEqual([]);

    const key = progressStorageKey(CUBS);
    changeInOtherTab(
      key,
      '{"version":2,"revision":2,"requirementIds":["camara","fotos","album"],"markedIds":["album"]}',
    );
    expect(marks(progress, CUBS)).toEqual(['album']);
    changeInOtherTab(key, 'null');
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
      '{"version":2,"revision":2,"requirementIds":["camara","album"],"markedIds":["camara","album"]}',
    );
    progress.setMark(CUBS, 'fotos', true);
    expect(marks(progress, CUBS)).toEqual(['album', 'camara', 'fotos']);
  });

  describe('al cambiar la edición de los requisitos', () => {
    const FIRST = card('CUBS', 'cubs-fotografo', ['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    /** `c` y `a` cambian de lugar, `b` se sustituye por `b2`, `d` se retira y `h` se agrega. */
    const SECOND = card('CUBS', 'cubs-fotografo', ['c', 'a', 'b2', 'e', 'f', 'g', 'h']);

    function markInFirst(...ids: string[]): void {
      const progress = reload(1);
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

    it('avisa si se retiran todas las marcas y, una vez visto, no guarda ids ni avisos', () => {
      markInFirst('b', 'd');
      const progress = reload();
      expect(progress.summary(SECOND).state).toBe('not-started');
      expect(progress.pendingUpdate(SECOND)).toEqual({ added: 2, removed: 2 });
      progress.acknowledgeUpdate(SECOND);
      expect(progress.pendingUpdate(SECOND)).toBeNull();
      expect(localStorage.getItem(progressStorageKey(SECOND))).toBe('null');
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
      reload(1).setMark(FIRST, 'g', true);
      expect(marks(reload(), SECOND)).toEqual(['a', 'g', 'h']);
      expect(reload().pendingUpdate(SECOND)).toBeNull();
    });

    it.each(['antes', 'después'])(
      '«Entendido» en la pestaña antigua conserva h al marcarla %s de aceptar la nueva edición',
      (order) => {
        const oldTab = reload(1);
        oldTab.setMark(FIRST, 'a', true);
        oldTab.setMark(FIRST, 'b', true);
        const newTab = tab(2);
        if (order === 'antes') {
          newTab.setMark(SECOND, 'h', true);
          oldTab.acknowledgeUpdate(FIRST);
          expect(marks(oldTab, SECOND)).toContain('h');
          expect(newTab.pendingUpdate(SECOND)).toEqual({ added: 2, removed: 2 });
        }
        newTab.acknowledgeUpdate(SECOND);
        if (order === 'después') newTab.setMark(SECOND, 'h', true);
        window.dispatchEvent(new StorageEvent('storage', { key: progressStorageKey(FIRST) }));
        expect(oldTab.pendingUpdate(FIRST)).toBeNull();
        expect(marks(oldTab, FIRST)).toEqual(['a']);
        oldTab.acknowledgeUpdate(FIRST);
        oldTab.setMark(FIRST, 'b', true);

        const reopened = reload();
        expect(marks(reopened, SECOND)).toEqual(['a', 'h']);
        expect(marks(reopened, FIRST)).toEqual(['a']);
        expect(reopened.pendingUpdate(SECOND)).toBeNull();
      },
    );

    it('si se abre primero la edición más corta, la anterior no repone bajas ni sus avisos', () => {
      const shorter = card('CUBS', FIRST.id, ['a', 'h']);
      const latest = reload();
      latest.setMark(shorter, 'h', true);
      const previous = tab(1);
      previous.setMark(FIRST, 'a', true);
      previous.acknowledgeUpdate(FIRST);
      window.dispatchEvent(new StorageEvent('storage', { key: progressStorageKey(FIRST) }));
      expect(marks(latest, shorter)).toEqual(['a', 'h']);
      expect(reload().pendingUpdate(shorter)).toBeNull();
      reload(1).reset(FIRST);
      expect(marks(reload(), shorter)).toEqual([]);
    });

    it('acepta una baja legítima aunque la nueva edición tenga menos requisitos', () => {
      markInFirst('a', 'b');
      const shorter = card('CUBS', FIRST.id, ['a']);
      const latest = reload();
      expect(latest.pendingUpdate(shorter)).toEqual({ added: 0, removed: 6 });
      latest.acknowledgeUpdate(shorter);
      expect(marks(reload(1), FIRST)).toEqual(['a']);
    });

    it('aplica la misma protección en memoria cuando no se puede guardar', () => {
      markInFirst('a');
      let revision = 2;
      TestBed.resetTestingModule();
      TestBed.overrideProvider(SPECIALTY_REVISION, { useValue: () => revision });
      const progress = TestBed.inject(SpecialtyProgressService);
      failWrites();
      progress.acknowledgeUpdate(SECOND);
      progress.setMark(SECOND, 'h', true);
      revision = 1;
      progress.acknowledgeUpdate(FIRST);
      revision = 2;
      expect(progress.isTemporary(SECOND)).toBe(true);
      expect(marks(progress, SECOND)).toEqual(['a', 'h']);
      expect(progress.pendingUpdate(SECOND)).toBeNull();
    });

    it('al recuperar espacio la pestaña anterior no pisa una revisión más reciente', () => {
      const previous = reload(1);
      previous.setMark(FIRST, 'a', true);
      const full = failWrites();
      previous.setMark(FIRST, 'b', true);
      expect(previous.isTemporary(FIRST)).toBe(true);
      full.mockRestore();
      const latest = tab(2);
      latest.acknowledgeUpdate(SECOND);
      latest.setMark(SECOND, 'h', true);
      previous.setMark(FIRST, 'g', true);
      const reopened = reload();
      expect(marks(reopened, SECOND)).toEqual(['a', 'g', 'h']);
      expect(reopened.pendingUpdate(SECOND)).toBeNull();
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
