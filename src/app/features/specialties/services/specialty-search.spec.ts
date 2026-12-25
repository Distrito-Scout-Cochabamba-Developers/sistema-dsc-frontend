import { CUBS_CATALOG } from '../data/cubs/cubs.catalog';
import { SCOUTS_CATALOG } from '../data/scouts/scouts.catalog';
import type { BranchCatalog } from '../specialty.models';
import { listSpecialties } from './specialty-catalog.service';
import { matchesSearch } from './specialty-search';

const item = (name: string, ...keywords: string[]) => ({ name, keywords });

describe('matchesSearch', () => {
  const photographer = item('Fotógrafo', 'cámara', 'álbum de fotos');

  it.each(['foto', 'FOTOGRAFO', 'fotógrafo', 'grafo', '  foto  ', 'CAMARA', 'cama', 'fotos'])(
    '«%s» encuentra por nombre o palabra clave',
    (query) => {
      expect(matchesSearch(photographer, query)).toBe(true);
    },
  );

  it('una palabra clave solo coincide desde el inicio de una de sus palabras', () => {
    const stalker = item('Acechador', 'rastros de animales');

    expect(matchesSearch(stalker, 'astro')).toBe(false);
    expect(matchesSearch(stalker, 'anim')).toBe(true);
  });

  it('exige todos los términos, en cualquier orden y aunque vengan de textos distintos', () => {
    expect(matchesSearch(photographer, 'cámara fotógrafo')).toBe(true);
    expect(matchesSearch(photographer, 'cámara robot')).toBe(false);
  });

  it('ignora los signos y sin letras no restringe', () => {
    expect(matchesSearch(item('Origami', 'walkie-talkie'), '¿walkie talkie?')).toBe(true);
    expect(matchesSearch(photographer, '¿?')).toBe(true);
    expect(matchesSearch(photographer, '')).toBe(true);
  });
});

describe('búsqueda en los catálogos publicados', () => {
  const find = (catalog: BranchCatalog, query: string) =>
    listSpecialties(catalog)
      .filter((specialty) => matchesSearch(specialty, query))
      .map(({ slug }) => slug);

  it.each([
    ['foto', ['fotografo']],
    ['FOTOGRAFO', ['fotografo']],
    ['astró', ['astronomo']],
    ['nudos', ['cabuyeria']],
    ['plantas', ['botanico', 'jardinero']],
    ['videojuegos', ['gamer']],
  ])('en Lobatos «%s» ofrece %j', (query, expected) => {
    expect(find(CUBS_CATALOG, query)).toEqual(expect.arrayContaining(expected));
  });

  it('«robot» encuentra Robótica solo en Exploradores', () => {
    expect(find(SCOUTS_CATALOG, 'robot')).toContain('robotica');
    expect(find(CUBS_CATALOG, 'robot')).not.toContain('robotica');
  });

  it('«astró» no trae especialidades ajenas en Exploradores', () => {
    expect(find(SCOUTS_CATALOG, 'astró')).toEqual(['astronomo']);
  });
});
