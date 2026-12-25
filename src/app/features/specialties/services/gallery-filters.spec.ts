import type {
  BranchCatalog,
  Specialty,
  SpecialtyCategory,
  SpecialtyCategoryId,
} from '../specialty.models';
import { describeEmptyGallery } from './empty-gallery';
import { type GalleryFilters, buildGallery } from './gallery-filters';
import type { ProgressState } from './specialty-progress.service';

const specialty = (name: string, category: SpecialtyCategoryId): Specialty => ({
  id: name,
  slug: name,
  name,
  branch: 'CUBS',
  category,
  badge: 'x.svg',
  description: '',
  keywords: [],
  requirements: [],
});

const category = (id: SpecialtyCategoryId, names: readonly string[]): SpecialtyCategory => ({
  id,
  name: id,
  specialties: names.map((name) => specialty(name, id)),
});

const CATALOG: BranchCatalog = {
  branch: 'CUBS',
  categories: [
    category('sports', ['Yudo', 'Ñandú', 'Óptica', 'Nudos', 'Ajedrez', 'Ábaco', 'Orden']),
    category('service', []),
    category('arts-expression', ['Pintor', 'Actor']),
  ],
};

const STATES: Readonly<Record<string, ProgressState>> = {
  Nudos: 'in-progress',
  Ajedrez: 'all-marked',
  Actor: 'in-progress',
};

const build = (filters: Partial<GalleryFilters>) =>
  buildGallery(
    CATALOG,
    { category: null, search: null, progress: null, ...filters },
    ({ name }) => STATES[name] ?? 'not-started',
  );

const names = (gallery: ReturnType<typeof buildGallery>) =>
  gallery.groups.map((group) => [group.id, group.specialties.map((item) => item.name)]);

const SPORTS = ['sports', ['Ábaco', 'Ajedrez', 'Nudos', 'Ñandú', 'Óptica', 'Orden', 'Yudo']];

describe('buildGallery', () => {
  it('agrupa en el orden del manual y alfabetiza en español dentro de cada grupo', () => {
    const gallery = build({});

    expect(names(gallery)).toEqual([SPORTS, ['arts-expression', ['Actor', 'Pintor']]]);
    expect(gallery.category).toBeNull();
  });

  it('no altera el orden del catálogo', () => {
    build({});

    expect(CATALOG.categories[2]!.specialties.map((item) => item.name)).toEqual([
      'Pintor',
      'Actor',
    ]);
  });

  it('con una categoría deja solo su grupo y sigue ofreciendo las demás', () => {
    const gallery = build({ category: 'sports' });

    expect(names(gallery)).toEqual([SPORTS]);
    expect(gallery.category).toBe('sports');
    expect(gallery.categories.map(({ id }) => id)).toEqual(['sports', 'arts-expression']);
  });

  it.each(['service', 'nature', 'no-existe', ''])(
    'la categoría «%s», sin fichas en la rama, equivale a todas',
    (id) => {
      const gallery = build({ category: id });

      expect(gallery.category).toBeNull();
      expect(gallery.groups).toHaveLength(2);
    },
  );

  it('la búsqueda descarta los grupos sin coincidencias y no afecta a las categorías ofrecidas', () => {
    const gallery = build({ search: ' AJE ' });

    expect(names(gallery)).toEqual([['sports', ['Ajedrez']]]);
    expect(gallery.search).toBe('AJE');
    expect(gallery.categories.map(({ id }) => id)).toEqual(['sports', 'arts-expression']);
  });

  it('la búsqueda se limita a la categoría elegida', () => {
    const gallery = build({ category: 'sports', search: 'pintor' });

    expect(gallery.groups).toEqual([]);
    expect(gallery.category).toBe('sports');
  });

  it.each([null, '', '   '])('sin texto (%j) deja la galería completa', (search) => {
    expect(names(build({ category: 'sports', search }))).toEqual([SPORTS]);
  });

  it('sin filtro de progreso incluye cualquier estado', () => {
    expect(build({}).progress).toBeNull();
    expect(names(build({}))).toEqual([SPORTS, ['arts-expression', ['Actor', 'Pintor']]]);
  });

  it('cada filtro de progreso deja solo las fichas en ese estado', () => {
    expect(names(build({ progress: 'in-progress' }))).toEqual([
      ['sports', ['Nudos']],
      ['arts-expression', ['Actor']],
    ]);
    expect(names(build({ progress: 'all-marked' }))).toEqual([['sports', ['Ajedrez']]]);
  });

  it('el progreso se combina con la categoría y la búsqueda sin quitar categorías ofrecidas', () => {
    const gallery = build({ progress: 'in-progress', category: 'sports', search: 'nud' });

    expect(names(gallery)).toEqual([['sports', ['Nudos']]]);
    expect(gallery.matches).toBe(1);
    expect(gallery.emptyReason).toBeNull();
    expect(gallery.categories.map(({ id }) => id)).toEqual(['sports', 'arts-expression']);
    expect(names(build({ progress: 'all-marked', category: 'arts-expression' }))).toEqual([]);
    expect(names(build({ progress: 'in-progress', search: 'ajedrez' }))).toEqual([]);
  });

  describe('motivo del vacío y mensajes combinados', () => {
    it('devuelve el total de coincidencias y sin motivo de vacío cuando hay resultados', () => {
      const gallery = build({ search: 'nudos', progress: 'in-progress' });

      expect(gallery.matches).toBe(1);
      expect(gallery.emptyReason).toBeNull();
      expect(describeEmptyGallery('Lobatos', gallery)).toBeNull();
    });

    it('indica progreso cuando la búsqueda coincide pero el filtro de progreso oculta el resultado', () => {
      const gallery = build({ search: 'pintor', progress: 'in-progress' });

      expect(gallery.matches).toBe(0);
      expect(gallery.emptyReason).toBe('progress');
      expect(describeEmptyGallery('Lobatos', gallery)).toEqual({
        cause: 'progress',
        title: 'Ninguna especialidad en «En progreso»',
        hint: 'Buscamos en Lobatos con el texto «pintor».',
      });
    });

    it('indica que aún no hay actividad si ninguna ficha de la rama tiene marcas', () => {
      const gallery = buildGallery(
        CATALOG,
        { category: null, search: 'pintor', progress: 'in-progress' },
        () => 'not-started',
      );

      expect(gallery.matches).toBe(0);
      expect(gallery.emptyReason).toBe('no-started');
      expect(describeEmptyGallery('Lobatos', gallery)).toEqual({
        cause: 'progress',
        title: 'Aún no empezaste ninguna especialidad',
        hint: 'Abre una ficha de Lobatos y marca los requisitos que ya cumpliste.',
      });
    });

    it('considera la actividad en otra categoría de la rama al explicar un vacío por progreso', () => {
      const onlySportsStarted: Readonly<Record<string, ProgressState>> = { Nudos: 'in-progress' };
      const gallery = buildGallery(
        CATALOG,
        { category: 'arts-expression', search: 'pintor', progress: 'in-progress' },
        ({ name }) => onlySportsStarted[name] ?? 'not-started',
      );

      expect(gallery.emptyReason).toBe('progress');
      expect(describeEmptyGallery('Lobatos', gallery)).toEqual({
        cause: 'progress',
        title: 'Ninguna especialidad en «En progreso»',
        hint: 'Buscamos en Lobatos · arts-expression con el texto «pintor».',
      });
    });

    it('indica búsqueda si el texto no coincide aunque se quite el filtro de progreso', () => {
      const gallery = build({ category: 'sports', search: 'zzzz', progress: 'in-progress' });

      expect(gallery.matches).toBe(0);
      expect(gallery.emptyReason).toBe('search');
      expect(describeEmptyGallery('Lobatos', gallery)).toEqual({
        cause: 'search',
        title: 'No encontramos «zzzz»',
        hint: 'Buscaste en Lobatos · sports · En progreso. Prueba con otra palabra.',
      });
    });

    it('si no hay texto y el progreso elegido no tiene fichas pero sí existe otro estado, sugiere quitar progreso', () => {
      const gallery = build({ category: 'arts-expression', progress: 'all-marked' });

      expect(gallery.emptyReason).toBe('progress');
      expect(describeEmptyGallery('Lobatos', gallery)).toEqual({
        cause: 'progress',
        title: 'Ninguna especialidad en «Todos marcados»',
        hint: 'Buscamos en Lobatos · arts-expression.',
      });
    });

    it('en un catálogo sin fichas no inventa un motivo de vacío', () => {
      const gallery = buildGallery(
        { branch: 'CUBS', categories: [] },
        { category: null, search: 'foto', progress: 'in-progress' },
        () => 'not-started',
      );

      expect(gallery.matches).toBe(0);
      expect(gallery.emptyReason).toBeNull();
      expect(describeEmptyGallery('Lobatos', gallery)).toBeNull();
    });
  });
});
