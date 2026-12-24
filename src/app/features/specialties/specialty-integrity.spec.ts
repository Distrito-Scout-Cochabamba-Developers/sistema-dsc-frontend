import { CUBS_CATALOG } from './data/cubs/cubs.catalog';
import { SCOUTS_CATALOG } from './data/scouts/scouts.catalog';
import { badgeUrl } from './services/specialty-catalog';
import { CUBS_SOURCE } from './sources/cubs/cubs.source';
import { SCOUTS_SOURCE } from './sources/scouts/scouts.source';
import type { BranchSource } from './sources/specialty-source.models';
import { findCatalogIssues, type CatalogIssueCode } from './specialty-integrity';
import type { BranchCatalog, Specialty, SpecialtyRequirement } from './specialty.models';

interface FileSystem {
  existsSync(path: string): boolean;
}

const { existsSync } = (
  globalThis as unknown as { process: { getBuiltinModule(id: string): FileSystem } }
).process.getBuiltinModule('node:fs');

const requirement = (over: Partial<SpecialtyRequirement> = {}): SpecialtyRequirement => ({
  id: 'nudo-llano',
  text: 'Hago un nudo llano bajo supervisión.',
  ...over,
});

const specialty = (over: Partial<Specialty> = {}): Specialty => ({
  id: 'cubs-cabuyeria',
  slug: 'cabuyeria',
  name: 'Cabuyería',
  branch: 'CUBS',
  category: 'nature',
  badge: 'cabuyeria.svg',
  description: 'Aprende nudos.',
  keywords: ['nudos'],
  requirements: [requirement()],
  ...over,
});

const catalog = (...specialties: Specialty[]): BranchCatalog => ({
  branch: 'CUBS',
  categories: [{ id: 'nature', name: 'Vida en Naturaleza', specialties }],
});

const other = (over: Partial<Specialty> = {}) =>
  specialty({ id: 'cubs-pionerias', slug: 'pionerias', badge: 'pionerias.svg', ...over });

const issuesOf = (...catalogs: BranchCatalog[]) => findCatalogIssues(catalogs, () => true);

describe('integridad del catálogo publicado', () => {
  it('no tiene fichas con datos inconsistentes ni insignias ausentes', () => {
    const issues = findCatalogIssues([CUBS_CATALOG, SCOUTS_CATALOG], (item) =>
      existsSync(`public${badgeUrl(item)}`),
    );
    expect(issues).toEqual([]);
  });

  it.each<[string, BranchCatalog, BranchSource]>([
    ['CUBS', CUBS_CATALOG, CUBS_SOURCE],
    ['SCOUTS', SCOUTS_CATALOG, SCOUTS_SOURCE],
  ])('%s registra la página de cada ficha y sigue el orden del manual', (_, published, source) => {
    for (const { id, specialties } of published.categories) {
      const { pages } = source.categories[id];
      expect(Object.keys(pages).sort()).toEqual(specialties.map((item) => item.id).sort());
      const order = specialties.map((item) => pages[item.id]!);
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
  });
});

describe('findCatalogIssues', () => {
  it('acepta un catálogo correcto, con homónimas en ramas distintas', () => {
    const scouts: BranchCatalog = {
      branch: 'SCOUTS',
      categories: [
        {
          id: 'nature',
          name: 'Vida en Naturaleza',
          specialties: [specialty({ id: 'scouts-cabuyeria', branch: 'SCOUTS' })],
        },
      ],
    };
    const pioneering = other({
      requirements: [
        requirement({ id: 'especialidad-cabuyeria', prerequisiteIds: ['cubs-cabuyeria'] }),
        requirement({ safetyExcerpt: 'bajo supervisión' }),
      ],
    });
    expect(issuesOf(catalog(specialty(), pioneering), scouts)).toEqual([]);
  });

  it.each<[CatalogIssueCode, Partial<Specialty>]>([
    ['invalid-id', { id: 'Pionerías' }],
    ['invalid-id', { id: 'scouts-pionerias' }],
    ['duplicate-id', { id: 'cubs-cabuyeria' }],
    ['invalid-slug', { slug: 'pionerías' }],
    ['duplicate-slug', { slug: 'cabuyeria' }],
    ['empty-name', { name: ' ' }],
    ['wrong-branch', { branch: 'SCOUTS' }],
    ['wrong-category', { category: 'sports' }],
    ['invalid-badge', { badge: '../exploradores/pionerias.svg' }],
    ['duplicate-badge', { badge: 'cabuyeria.svg' }],
    ['empty-description', { description: '' }],
    ['missing-keywords', { keywords: [] }],
    ['invalid-keywords', { keywords: ['nudos', 'Nudos'] }],
    ['invalid-keywords', { keywords: [''] }],
    ['missing-requirements', { requirements: [] }],
    ['invalid-requirement-id', { requirements: [requirement({ id: 'requisito-1' })] }],
    ['invalid-requirement-id', { requirements: [requirement({ id: '1' })] }],
    ['duplicate-requirement-id', { requirements: [requirement(), requirement()] }],
    ['empty-requirement', { requirements: [requirement({ text: '' })] }],
    ['empty-requirement', { requirements: [requirement({ title: '' })] }],
    ['empty-requirement', { requirements: [requirement({ omissionNote: '' })] }],
    ['invalid-safety-excerpt', { requirements: [requirement({ safetyExcerpt: 'con casco' })] }],
    ['invalid-safety-excerpt', { requirements: [requirement({ safetyExcerpt: '' })] }],
    ['unknown-prerequisite', { requirements: [requirement({ prerequisiteIds: ['cubs-nada'] })] }],
    [
      'unknown-prerequisite',
      {
        id: 'cubs-pionerias',
        requirements: [requirement({ prerequisiteIds: ['cubs-pionerias'] })],
      },
    ],
  ])('señala %s e identifica la ficha: %j', (code, over) => {
    const broken = other(over);
    const issues = issuesOf(catalog(specialty(), broken));
    expect(issues.map((issue) => issue.code)).toEqual([code]);
    expect(issues[0]).toMatchObject({ branch: 'CUBS', specialtyId: broken.id });
    expect(issues[0]!.detail).not.toBe('');
  });

  it('señala la insignia ausente', () => {
    const issues = findCatalogIssues(
      [catalog(specialty(), other())],
      (item) => item.badge !== 'pionerias.svg',
    );
    expect(issues).toMatchObject([{ code: 'missing-badge', specialtyId: 'cubs-pionerias' }]);
  });

  it('no acepta como prerrequisito una especialidad de otra rama', () => {
    const scouts: BranchCatalog = {
      branch: 'SCOUTS',
      categories: [
        {
          id: 'nature',
          name: 'Vida en Naturaleza',
          specialties: [
            specialty({
              id: 'scouts-pionerias',
              branch: 'SCOUTS',
              requirements: [requirement({ prerequisiteIds: ['cubs-cabuyeria'] })],
            }),
          ],
        },
      ],
    };
    expect(issuesOf(catalog(specialty()), scouts)).toMatchObject([
      { code: 'unknown-prerequisite', specialtyId: 'scouts-pionerias' },
    ]);
  });
});
