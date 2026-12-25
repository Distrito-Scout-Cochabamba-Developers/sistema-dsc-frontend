import type {
  BranchCatalog,
  Specialty,
  SpecialtyCategory,
  SpecialtyCategoryId,
} from '../specialty.models';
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
    expect(gallery.categories.map(({ id }) => id)).toEqual(['sports', 'arts-expression']);
    expect(names(build({ progress: 'all-marked', category: 'arts-expression' }))).toEqual([]);
    expect(names(build({ progress: 'in-progress', search: 'ajedrez' }))).toEqual([]);
  });
});
