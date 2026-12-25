import { CUBS_CATALOG } from './data/cubs/cubs.catalog';
import { SCOUTS_CATALOG } from './data/scouts/scouts.catalog';
import { listSpecialties } from './services/branch-specialties';
import { findBranch, findPrerequisites, findSpecialty } from './services/specialty-catalog.service';
import { specialtyPath } from './services/specialty-urls';
import { CUBS_SOURCE } from './sources/cubs/cubs.source';
import { SCOUTS_SOURCE } from './sources/scouts/scouts.source';
import {
  findPublicationIssues,
  type Publication,
  type PublicationIssueCode,
} from './specialty-publication';
import {
  SPECIALTY_BRANCHES,
  type BranchCatalog,
  type Specialty,
  type SpecialtyBranchCode,
} from './specialty.models';

interface FileSystem {
  readdirSync(path: string): string[];
}

const { readdirSync } = (
  globalThis as unknown as { process: { getBuiltinModule(id: string): FileSystem } }
).process.getBuiltinModule('node:fs');

const FILES = Object.fromEntries(
  SPECIALTY_BRANCHES.map(({ code, slug }) => [
    code,
    readdirSync(`public/assets/especialidades/${slug}`),
  ]),
) as Record<SpecialtyBranchCode, string[]>;

const PUBLISHED: Publication = {
  catalogs: [CUBS_CATALOG, SCOUTS_CATALOG],
  sources: [CUBS_SOURCE, SCOUTS_SOURCE],
  badgeFiles: (branch) => FILES[branch],
};

/** Archivos de insignia reales, con los de Lobatos modificados. */
const cubsBadges =
  (change: (files: string[]) => string[]): Publication['badgeFiles'] =>
  (branch) =>
    branch === 'CUBS' ? change(FILES.CUBS) : FILES[branch];

/** Publicación real con las categorías de Lobatos modificadas. */
const withCubs = (
  change: (categories: BranchCatalog['categories']) => BranchCatalog['categories'],
): Publication => ({
  ...PUBLISHED,
  catalogs: [{ ...CUBS_CATALOG, categories: change(CUBS_CATALOG.categories) }, SCOUTS_CATALOG],
});

const withSports = (change: (specialties: readonly Specialty[]) => readonly Specialty[]) =>
  withCubs((categories) =>
    categories.map((category) =>
      category.id === 'sports'
        ? { ...category, specialties: change(category.specialties) }
        : category,
    ),
  );

const edit = (id: string, over: (specialty: Specialty) => Partial<Specialty>) =>
  withSports((specialties) =>
    specialties.map((item) => (item.id === id ? { ...item, ...over(item) } : item)),
  );

describe('publicación del catálogo', () => {
  it('las dos ramas están completas y sin inconsistencias', () => {
    expect(findPublicationIssues(PUBLISHED)).toEqual([]);
  });

  // Los totales del manual van aquí a mano: quitar una ficha del catálogo y de su fuente a la vez
  // no genera ningún problema de publicación.
  it.each([
    { catalog: CUBS_CATALOG, cards: 65, requirements: 411 },
    { catalog: SCOUTS_CATALOG, cards: 74, requirements: 436 },
  ])('$catalog.branch publica $cards fichas y $requirements requisitos', (expected) => {
    const specialties = listSpecialties(expected.catalog);
    expect(specialties).toHaveLength(expected.cards);
    expect(specialties.flatMap(({ requirements }) => requirements)).toHaveLength(
      expected.requirements,
    );
  });

  it('cada ficha se abre en su propia dirección', () => {
    for (const catalog of PUBLISHED.catalogs) {
      for (const specialty of listSpecialties(catalog)) {
        const [, , branch, slug] = specialtyPath(specialty).split('/');
        expect(findBranch(branch!)?.code, specialty.id).toBe(catalog.branch);
        expect(findSpecialty(catalog, slug!)?.specialty, specialty.id).toBe(specialty);
      }
    }
  });

  it('Pionerías de Lobatos exige Cabuyería', () => {
    const { specialty } = findSpecialty(CUBS_CATALOG, 'pionerias')!;
    expect(findPrerequisites(CUBS_CATALOG, specialty).map(({ id }) => id)).toEqual([
      'cubs-cabuyeria',
    ]);
  });
});

describe('findPublicationIssues', () => {
  it.each<[PublicationIssueCode, string, Publication]>([
    [
      'missing-specialty',
      'cubs-ecuestre',
      {
        ...withSports((all) => all.filter(({ id }) => id !== 'cubs-ecuestre')),
        badgeFiles: cubsBadges((files) => files.filter((file) => file !== 'ecuestre.svg')),
      },
    ],
    [
      'unregistered-specialty',
      'cubs-surfista',
      {
        ...withSports((all) => [
          ...all,
          { ...all[0]!, id: 'cubs-surfista', slug: 'surfista', name: 'Surf', badge: 'surf.svg' },
        ]),
        badgeFiles: cubsBadges((files) => [...files, 'surf.svg']),
      },
    ],
    ['wrong-order', 'cubs-atleta', withSports(([first, ...rest]) => [...rest, first!])],
    [
      'wrong-requirement-count',
      'cubs-natacion',
      edit('cubs-natacion', ({ requirements }) => ({ requirements: requirements.slice(1) })),
    ],
    [
      'missing-badge',
      'cubs-atleta',
      {
        ...PUBLISHED,
        badgeFiles: cubsBadges((files) => files.filter((file) => file !== 'atleta.svg')),
      },
    ],
    ['empty-description', 'cubs-atleta', edit('cubs-atleta', () => ({ description: ' ' }))],
    [
      'invalid-suggestion',
      'cubs-atleta',
      {
        ...PUBLISHED,
        suggest: (_, { id }) =>
          id === 'cubs-atleta' ? [SCOUTS_CATALOG.categories[2]!.specialties[0]!] : [],
      },
    ],
    [
      'invalid-suggestion',
      'cubs-atleta',
      { ...PUBLISHED, suggest: (_, item) => (item.id === 'cubs-atleta' ? [item] : []) },
    ],
  ])('señala %s en %s', (code, specialtyId, publication) => {
    const issues = findPublicationIssues(publication);
    expect(issues).toMatchObject([{ branch: 'CUBS', code, specialtyId }]);
    expect(issues[0]!.detail).not.toBe('');
  });

  it('señala una ficha puesta en otra categoría aunque sus datos sean coherentes', () => {
    const athlete = CUBS_CATALOG.categories[2]!.specialties[0]!;
    const publication = withCubs((categories) =>
      categories.map((category) => {
        if (category.id === 'sports') {
          return { ...category, specialties: category.specialties.slice(1) };
        }
        return category.id === 'nature'
          ? {
              ...category,
              specialties: [...category.specialties, { ...athlete, category: 'nature' }],
            }
          : category;
      }),
    );
    expect(findPublicationIssues(publication)).toMatchObject([
      { code: 'misplaced-specialty', specialtyId: 'cubs-atleta' },
    ]);
  });

  it('señala las categorías que no siguen el orden del manual', () => {
    const publication = withCubs(([first, second, ...rest]) => [second!, first!, ...rest]);
    expect(findPublicationIssues(publication)).toMatchObject([
      { branch: 'CUBS', code: 'wrong-categories' },
    ]);
  });

  it('señala todas las fichas de una rama sin catálogo', () => {
    const issues = findPublicationIssues({ ...PUBLISHED, catalogs: [CUBS_CATALOG] });
    const missing = issues.filter(({ code }) => code === 'missing-specialty');
    expect(missing).toHaveLength(listSpecialties(SCOUTS_CATALOG).length);
  });

  it('señala el archivo de insignia que ninguna ficha usa', () => {
    const issues = findPublicationIssues({
      ...PUBLISHED,
      badgeFiles: cubsBadges((files) => [...files, 'sobrante.svg']),
    });
    expect(issues).toEqual([{ branch: 'CUBS', code: 'orphan-badge', detail: 'sobrante.svg' }]);
  });
});
