import {
  continuityExit,
  findBranch,
  hasPublishedGallery,
  listBranchContinuity,
  resolveSpecialtyLink,
} from './specialty-continuity';
import { findCatalogIssues } from './specialty-integrity';
import type { BranchCatalog, RetiredSpecialty, Specialty } from './specialty.models';

const specialty = (over: Partial<Specialty> = {}): Specialty => ({
  id: 'cubs-fotografo',
  slug: 'fotografo',
  name: 'Fotógrafo',
  branch: 'CUBS',
  category: 'arts-expression',
  badge: 'fotografo.svg',
  description: 'Aprende fotografía.',
  keywords: ['foto'],
  requirements: [{ id: 'camara', text: 'Conozco las partes de una cámara.' }],
  ...over,
});

const retired: RetiredSpecialty = {
  id: 'cubs-fotografo',
  slug: 'fotografo',
  name: 'Fotógrafo',
};

const activeCatalog = (over: Partial<BranchCatalog> = {}): BranchCatalog => ({
  branch: 'CUBS',
  categories: [{ id: 'arts-expression', name: 'Arte y Expresión', specialties: [specialty()] }],
  ...over,
});

const lastRetiredCatalog: BranchCatalog = {
  branch: 'CUBS',
  categories: [{ id: 'arts-expression', name: 'Arte y Expresión', specialties: [] }],
  retired: [retired],
  aliases: [{ slug: 'camarografo', targetSlug: 'fotografo' }],
};

const emptyWithoutHistory: BranchCatalog = {
  branch: 'CUBS',
  categories: [],
};

describe('política compartida de continuidad de especialidades', () => {
  it('distingue entre ofrecer la galería de la rama y conservar enlaces de retiros y alias', () => {
    expect(hasPublishedGallery(activeCatalog())).toBe(true);
    expect(hasPublishedGallery(lastRetiredCatalog)).toBe(false);
    expect(hasPublishedGallery(emptyWithoutHistory)).toBe(false);

    const continuity = listBranchContinuity(lastRetiredCatalog);
    expect(continuity.galleryPath).toBeNull();
    expect(
      continuity.entries.map((entry) => [
        entry.kind,
        entry.path,
        entry.kind === 'alias' ? entry.target.path : entry.path,
      ]),
    ).toEqual([
      ['retired', '/especialidades/lobatos/fotografo', '/especialidades/lobatos/fotografo'],
      ['alias', '/especialidades/lobatos/camarografo', '/especialidades/lobatos/fotografo'],
    ]);
  });

  it('una rama vacía sin historial no ofrece galería ni entradas', () => {
    const continuity = listBranchContinuity(emptyWithoutHistory);
    expect(continuity.galleryPath).toBeNull();
    expect(continuity.entries).toEqual([]);
  });

  it('resuelve ficha vigente, retirada, alias hacia vigente o retirada y dirección desconocida', () => {
    const catalog = activeCatalog({
      retired: [{ id: 'cubs-radio', slug: 'radio', name: 'Radio' }],
      aliases: [
        { slug: 'foto-antigua', targetSlug: 'fotografo' },
        { slug: 'radioescucha', targetSlug: 'radio' },
        { slug: 'encadenado', targetSlug: 'foto-antigua' },
        { slug: 'roto', targetSlug: 'no-existe' },
      ],
    });

    expect(resolveSpecialtyLink(catalog, 'fotografo')).toMatchObject({
      kind: 'active',
      path: '/especialidades/lobatos/fotografo',
      hasGallery: true,
    });
    expect(resolveSpecialtyLink(catalog, 'radio')).toMatchObject({
      kind: 'retired',
      path: '/especialidades/lobatos/radio',
      hasGallery: true,
    });
    expect(resolveSpecialtyLink(catalog, 'foto-antigua')).toMatchObject({
      kind: 'alias',
      targetSlug: 'fotografo',
      target: { kind: 'active', path: '/especialidades/lobatos/fotografo' },
    });
    expect(resolveSpecialtyLink(catalog, 'radioescucha')).toMatchObject({
      kind: 'alias',
      targetSlug: 'radio',
      target: { kind: 'retired', path: '/especialidades/lobatos/radio' },
    });
    // Nunca encadena alias ni redirige hacia destinos inexistentes.
    expect(resolveSpecialtyLink(catalog, 'encadenado')).toMatchObject({
      kind: 'unknown',
      hasGallery: true,
    });
    expect(resolveSpecialtyLink(catalog, 'roto')).toMatchObject({
      kind: 'unknown',
      hasGallery: true,
    });
  });

  it('resuelve retiro y alias incluso tras retirar la última ficha, con salida al selector', () => {
    const retiredResolution = resolveSpecialtyLink(lastRetiredCatalog, 'fotografo');
    expect(retiredResolution).toMatchObject({
      kind: 'retired',
      hasGallery: false,
      path: '/especialidades/lobatos/fotografo',
    });
    expect(continuityExit(retiredResolution)).toEqual({
      label: 'Elegir una rama',
      path: '/especialidades',
    });

    const aliasResolution = resolveSpecialtyLink(lastRetiredCatalog, 'camarografo');
    expect(aliasResolution).toMatchObject({
      kind: 'alias',
      targetSlug: 'fotografo',
      hasGallery: false,
      target: { kind: 'retired', path: '/especialidades/lobatos/fotografo' },
    });

    const unknownResolution = resolveSpecialtyLink(lastRetiredCatalog, 'otra');
    expect(unknownResolution).toMatchObject({ kind: 'unknown', hasGallery: false });
    expect(continuityExit(unknownResolution)).toEqual({
      label: 'Elegir una rama',
      path: '/especialidades',
    });
  });

  it('ofrece la galería de la rama como salida solo cuando la rama tiene fichas vigentes', () => {
    const unknownInActive = resolveSpecialtyLink(activeCatalog(), 'no-existe');
    expect(continuityExit(unknownInActive)).toEqual({
      label: 'Ver las especialidades de Lobatos',
      path: '/especialidades/lobatos',
    });
    expect(continuityExit({ hasGallery: false })).toEqual({
      label: 'Elegir una rama',
      path: '/especialidades',
    });
    expect(findBranch('lobatos')?.code).toBe('CUBS');
    expect(findBranch('rovers')).toBeUndefined();
  });

  it('falla al enumerar si una rama sin fichas vigentes tiene un alias roto o encadenado', () => {
    const broken: BranchCatalog = {
      branch: 'CUBS',
      categories: [],
      aliases: [{ slug: 'antigua', targetSlug: 'no-existe' }],
    };
    expect(() => listBranchContinuity(broken)).toThrow(/antigua/);

    const chained: BranchCatalog = {
      ...lastRetiredCatalog,
      aliases: [
        { slug: 'camarografo', targetSlug: 'fotografo' },
        { slug: 'lente', targetSlug: 'camarografo' },
      ],
    };
    expect(() => listBranchContinuity(chained)).toThrow(/lente/);
  });

  it('mantiene las comprobaciones de integridad cuando se retira la última ficha de la rama', () => {
    const scouts: BranchCatalog = {
      branch: 'SCOUTS',
      categories: [
        {
          id: 'science-technology',
          name: 'Ciencia y Tecnología',
          specialties: [
            specialty({
              id: 'scouts-fotografo',
              branch: 'SCOUTS',
              category: 'science-technology',
            }),
          ],
        },
      ],
    };

    expect(findCatalogIssues([lastRetiredCatalog, scouts], () => true)).toEqual([]);

    const invalidAliases: BranchCatalog = {
      ...lastRetiredCatalog,
      aliases: [
        { slug: 'camarografo', targetSlug: 'fotografo' },
        { slug: 'camarografo', targetSlug: 'fotografo' },
        { slug: 'lente', targetSlug: 'camarografo' },
      ],
    };
    expect(findCatalogIssues([invalidAliases, scouts], () => true).map((i) => i.code)).toEqual([
      'duplicate-alias',
      'chained-alias',
    ]);
  });
});
