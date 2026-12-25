import {
  SPECIALTY_BRANCHES,
  type BranchCatalog,
  type Specialty,
  type SpecialtyCategoryId,
} from '../specialty.models';
import { relatedSpecialties } from './related-specialties';
import { listSpecialties } from './branch-specialties';
import { SpecialtyCatalogService } from './specialty-catalog.service';

const specialty = (
  slug: string,
  category: SpecialtyCategoryId,
  keywords: readonly string[] = [],
  overrides: Partial<Specialty> = {},
): Specialty => ({
  id: `cubs-${slug}`,
  slug,
  name: slug,
  branch: 'CUBS',
  category,
  badge: `${slug}.svg`,
  description: '',
  keywords,
  requirements: [],
  ...overrides,
});

const catalogOf = (...specialties: readonly Specialty[]): BranchCatalog => ({
  branch: 'CUBS',
  categories: [...new Set(specialties.map(({ category }) => category))].map((id) => ({
    id,
    name: id,
    specialties: specialties.filter(({ category }) => category === id),
  })),
});

const suggest = (current: Specialty, ...others: readonly Specialty[]) =>
  relatedSpecialties(catalogOf(current, ...others), current).map(({ slug }) => slug);

const PHOTO = specialty('fotografo', 'arts-expression', ['fotos', 'cámara', 'retratos']);

describe('relatedSpecialties', () => {
  it('sin candidatas afines no completa con otras de la rama', () => {
    expect(suggest(PHOTO)).toEqual([]);
    expect(suggest(PHOTO, specialty('campista', 'nature', ['carpa']))).toEqual([]);
  });

  it('con una sola candidata devuelve solo esa', () => {
    expect(
      suggest(
        PHOTO,
        specialty('campista', 'nature', ['carpa']),
        specialty('actor', 'arts-expression'),
      ),
    ).toEqual(['actor']);
  });

  it('con más de tres candidatas elige las más afines, de mayor a menor', () => {
    expect(
      suggest(
        PHOTO,
        specialty('actor', 'arts-expression'),
        specialty('digital', 'science-technology', ['fotos']),
        specialty('cineasta', 'arts-expression', ['cámara']),
        specialty('creador', 'arts-expression', ['fotos', 'cámara']),
      ),
    ).toEqual(['creador', 'cineasta', 'digital']);
  });

  it('una ficha que coincide por varios motivos aparece una sola vez', () => {
    expect(suggest(PHOTO, specialty('creador', 'arts-expression', PHOTO.keywords))).toEqual([
      'creador',
    ]);
  });

  it('nombrar el mismo interés de varias formas no suma afinidad', () => {
    const current = specialty('numismatica', 'arts-expression', ['monedas', 'países']);
    expect(
      suggest(
        current,
        specialty('repetida', 'nature', ['monedas', 'moneda', 'monedas antiguas']),
        specialty('variada', 'nature', ['monedas', 'países']),
      ),
    ).toEqual(['variada', 'repetida']);
  });

  it('reconoce el interés sin importar tildes, mayúsculas ni plural', () => {
    expect(suggest(PHOTO, specialty('cine', 'nature', ['Camaras']))).toEqual(['cine']);
  });

  it('distingue la ñ de la n', () => {
    const milker = specialty('lechero', 'service', ['ordeñar']);
    expect(suggest(milker, specialty('hogar', 'nature', ['ordenar']))).toEqual([]);
    expect(suggest(milker, specialty('granjero', 'nature', ['Ordeñar']))).toEqual(['granjero']);
  });

  it('un interés idéntico pesa más que una coincidencia parcial', () => {
    const current = specialty('forestal', 'nature', ['árboles']);
    expect(
      suggest(
        current,
        specialty('antropologo', 'science-technology', ['árbol genealógico']),
        specialty('botanico', 'science-technology', ['árboles']),
      ),
    ).toEqual(['botanico', 'antropologo']);
  });

  it('a igual afinidad prefiere el interés que la ficha nombra antes', () => {
    expect(
      suggest(
        PHOTO,
        specialty('pintor', 'arts-expression', ['retratos']),
        specialty('cineasta', 'arts-expression', ['cámara']),
        specialty('creador', 'arts-expression', ['fotos']),
      ),
    ).toEqual(['creador', 'cineasta', 'pintor']);
  });

  it('sin intereses en común sigue el orden del manual desde la ficha', () => {
    const [a, b, c, d, e] = ['a', 'b', 'c', 'd', 'e'].map((slug) => specialty(slug, 'sports'));
    const catalog = catalogOf(a!, b!, c!, d!, e!);
    expect(relatedSpecialties(catalog, d!).map(({ slug }) => slug)).toEqual(['e', 'a', 'b']);
  });

  it('descarta la homónima de otra rama aunque sea la más afín', () => {
    const homonym = specialty('fotografo', 'arts-expression', PHOTO.keywords, {
      id: 'scouts-fotografo',
      branch: 'SCOUTS',
    });
    expect(suggest(PHOTO, homonym, specialty('actor', 'arts-expression'))).toEqual(['actor']);
  });

  it.each(SPECIALTY_BRANCHES)(
    'cada ficha de $name recibe sugerencias distintas de su rama, sin incluirse',
    async ({ code }) => {
      const catalog = await new SpecialtyCatalogService().loadBranch(code);
      const published = listSpecialties(catalog);
      for (const current of published) {
        const related = relatedSpecialties(catalog, current);
        expect(related.length, current.slug).toBeLessThanOrEqual(3);
        expect(new Set(related).size, current.slug).toBe(related.length);
        expect(related, current.slug).not.toContain(current);
        expect(
          related.every((item) => published.includes(item)),
          current.slug,
        ).toBe(true);
      }
    },
  );
});
