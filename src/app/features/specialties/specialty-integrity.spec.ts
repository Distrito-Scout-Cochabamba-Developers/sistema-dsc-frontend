import { findCatalogIssues, type CatalogIssueCode } from './specialty-integrity';
import type {
  BranchCatalog,
  RetiredSpecialty,
  Specialty,
  SpecialtyAlias,
  SpecialtyRequirement,
} from './specialty.models';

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
  specialty({
    id: 'cubs-pionerias',
    slug: 'pionerias',
    name: 'Pionerías',
    badge: 'pionerias.svg',
    ...over,
  });

const issuesOf = (...catalogs: BranchCatalog[]) => findCatalogIssues(catalogs, () => true);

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
    ['duplicate-name', { name: 'Cabuyería' }],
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

  describe('direcciones anteriores y retiros', () => {
    const scouts: BranchCatalog = {
      branch: 'SCOUTS',
      categories: [
        {
          id: 'nature',
          name: 'Vida en Naturaleza',
          specialties: [specialty({ id: 'scouts-campismo', slug: 'campismo', branch: 'SCOUTS' })],
        },
      ],
      aliases: [{ slug: 'acampada', targetSlug: 'campismo' }],
      retired: [{ id: 'scouts-telegrafista', slug: 'telegrafista', name: 'Telegrafista' }],
    };
    const retired: RetiredSpecialty = {
      id: 'cubs-radioescucha',
      slug: 'radioescucha',
      name: 'Radioescucha',
    };
    const alias = (slug: string, targetSlug: string): SpecialtyAlias => ({ slug, targetSlug });
    const issuesWith = (over: Pick<BranchCatalog, 'aliases' | 'retired'>) =>
      issuesOf({ ...catalog(specialty()), ...over }, scouts);

    it('acepta alias hacia una ficha vigente o retirada, aunque la otra rama use la misma dirección', () => {
      expect(
        issuesWith({
          aliases: [
            alias('nudos', 'cabuyeria'),
            alias('amarres', 'cabuyeria'),
            alias('campismo', 'cabuyeria'),
            alias('radio', 'radioescucha'),
          ],
          retired: [retired],
        }),
      ).toEqual([]);
    });

    it.each<[CatalogIssueCode, readonly SpecialtyAlias[], readonly string[]]>([
      ['invalid-alias', [alias('Nudós', 'cabuyeria')], ['Nudós']],
      ['duplicate-alias', [alias('nudos', 'cabuyeria'), alias('nudos', 'radioescucha')], ['nudos']],
      ['alias-conflict', [alias('cabuyeria', 'radioescucha')], ['cabuyeria']],
      ['alias-conflict', [alias('radioescucha', 'cabuyeria')], ['radioescucha']],
      ['circular-alias', [alias('nudos', 'nudos')], ['nudos']],
      ['circular-alias', [alias('nudos', 'lazos'), alias('lazos', 'nudos')], ['nudos', 'lazos']],
      ['chained-alias', [alias('nudos', 'lazos'), alias('lazos', 'cabuyeria')], ['nudos']],
      ['cross-branch-alias', [alias('nudos', 'campismo')], ['nudos']],
      ['cross-branch-alias', [alias('nudos', 'acampada')], ['nudos']],
      ['cross-branch-alias', [alias('nudos', 'telegrafista')], ['nudos']],
      ['unknown-alias-target', [alias('nudos', 'no-existe')], ['nudos']],
    ])('señala %s: %j', (code, aliases, slugs) => {
      const issues = issuesWith({ aliases, retired: [retired] });
      expect(issues.map((issue) => issue.code)).toEqual(slugs.map(() => code));
      for (const [index, slug] of slugs.entries()) {
        expect(issues[index]!.branch).toBe('CUBS');
        expect(issues[index]!.detail).toContain(slug);
      }
    });

    it.each<[CatalogIssueCode, Partial<RetiredSpecialty>]>([
      ['invalid-id', { id: 'scouts-radioescucha' }],
      ['duplicate-id', { id: 'cubs-cabuyeria' }],
      ['invalid-slug', { slug: 'Radio Escucha' }],
      ['duplicate-slug', { slug: 'cabuyeria' }],
      ['empty-name', { name: ' ' }],
    ])('señala %s en una ficha retirada: %j', (code, over) => {
      const broken = { ...retired, ...over };
      expect(issuesWith({ retired: [broken] })).toMatchObject([
        { code, branch: 'CUBS', specialtyId: broken.id },
      ]);
    });

    it('no acepta una ficha retirada como prerrequisito', () => {
      const dependent = other({
        requirements: [requirement({ prerequisiteIds: ['cubs-radioescucha'] })],
      });
      expect(
        issuesOf({ ...catalog(specialty(), dependent), retired: [retired] }, scouts),
      ).toMatchObject([{ code: 'unknown-prerequisite', specialtyId: 'cubs-pionerias' }]);
    });
  });
});
