import { listSpecialties } from './services/branch-specialties';
import { badgeUrl, branchPath, emblemUrl, specialtyPath } from './services/specialty-urls';
import {
  SPECIALTY_BRANCHES,
  type BranchCatalog,
  type Specialty,
  type SpecialtyBranch,
  type SpecialtyBranchCode,
} from './specialty.models';

/** Lado en píxeles de la imagen PNG de las vistas previas. */
export const PREVIEW_IMAGE_SIZE = 400;

/** Imagen oficial de una página; se publica como PNG porque los receptores no muestran SVG. */
export interface PreviewImage {
  /** Ruta pública del original. */
  readonly source: string;
  readonly alt: string;
  /** Color sobre el que se dibuja el original, que tiene transparencia. */
  readonly background: string;
}

/** Datos públicos con los que otra aplicación presenta el enlace a una página. */
export interface PagePreview {
  /** Ruta en la que se sirve. */
  readonly path: string;
  /** Ruta con la que se presenta; difiere de `path` en las direcciones anteriores. */
  readonly canonicalPath: string;
  readonly title: string;
  readonly description: string;
  readonly image: PreviewImage;
}

/** Direcciones absolutas de una vista previa. */
export interface PreviewUrls {
  readonly url: string;
  readonly imageUrl: string;
}

const EMBLEM_BACKGROUND: Readonly<Record<SpecialtyBranchCode, string>> = {
  CUBS: '#fac101',
  SCOUTS: '#293d9b',
};

/** Título del documento en la galería de una rama, o en la elección de rama si no hay ninguna. */
export function branchTitle(branch?: SpecialtyBranch): string {
  return branch ? `Especialidades de ${branch.name} | DSC` : 'Especialidades | DSC';
}

/** Título del documento en una ficha; incluye la rama para distinguir las homónimas. */
export function specialtyTitle(
  { name }: Pick<Specialty, 'name'>,
  branch: Pick<SpecialtyBranch, 'name'>,
): string {
  return `${name}, especialidad de ${branch.name} | DSC`;
}

/** Título del documento en el aviso de una especialidad retirada. */
export function retiredTitle(
  { name }: Pick<Specialty, 'name'>,
  branch: Pick<SpecialtyBranch, 'name'>,
): string {
  return `${name}, especialidad retirada de ${branch.name} | DSC`;
}

/**
 * Vistas previas de `/especialidades`, de cada rama con fichas, de cada ficha publicada o retirada y
 * de sus direcciones anteriores.
 *
 * @param catalogs - Catálogos que se publican juntos.
 * @throws {Error} Si una dirección anterior no lleva a una ficha de su rama.
 */
export function listPagePreviews(catalogs: readonly BranchCatalog[]): readonly PagePreview[] {
  const branchPages = catalogs.flatMap((catalog) => {
    const { branch: code, aliases, retired } = catalog;
    const branch = SPECIALTY_BRANCHES.find((item) => item.code === code)!;
    const specialties = listSpecialties(catalog);
    if (specialties.length === 0) return [];
    const emblem: PreviewImage = {
      source: emblemUrl(branch),
      alt: `Emblema de ${branch.name}`,
      background: EMBLEM_BACKGROUND[code],
    };
    const cards = [
      ...specialties.map((specialty) => ({
        path: specialtyPath(specialty),
        title: specialtyTitle(specialty, branch),
        description: specialty.description,
        image: {
          source: badgeUrl(specialty),
          alt: `Insignia de ${specialty.name}`,
          background: '#ffffff',
        },
      })),
      ...(retired ?? []).map((specialty) => ({
        path: specialtyPath({ branch: code, slug: specialty.slug }),
        title: retiredTitle(specialty, branch),
        description: `Esta especialidad ya no forma parte del catálogo de ${branch.name}.`,
        image: emblem,
      })),
    ];
    return [
      {
        path: branchPath(branch),
        title: branchTitle(branch),
        description: `Insignias y requisitos de las especialidades de ${branch.name}.`,
        image: emblem,
      },
      ...cards,
      ...(aliases ?? []).map(({ slug, targetSlug }) => {
        const path = specialtyPath({ branch: code, slug });
        const targetPath = specialtyPath({ branch: code, slug: targetSlug });
        const target = cards.find((card) => card.path === targetPath);
        if (!target) throw new Error(`${path} lleva a una ficha inexistente: ${targetSlug}`);
        return { ...target, path, canonicalPath: targetPath };
      }),
    ];
  });
  const pages: readonly (Omit<PagePreview, 'canonicalPath'> & Partial<PagePreview>)[] = [
    {
      path: '/especialidades',
      title: branchTitle(),
      description: 'Insignias y requisitos de las especialidades de cada rama.',
      image: {
        source: '/assets/branding/logo-dsc.png',
        alt: 'Distrito Scout Cochabamba',
        background: '#ffffff',
      },
    },
    ...branchPages,
  ];
  return pages.map((page) => ({ canonicalPath: page.path, ...page }));
}

/**
 * Pone los metadatos de una página en el HTML compilado de la aplicación.
 *
 * @remarks
 * No incluye `<link rel="canonical">`: al navegar dentro de la SPA quedaría el de la primera página
 * y el menú Compartir de algunos navegadores enviaría esa dirección.
 *
 * @param indexHtml - `index.html` generado por Angular.
 * @returns El mismo documento con su título y sus metadatos en lugar del título genérico.
 * @throws {Error} Si el documento no tiene título que reemplazar.
 */
export function renderPagePreview(
  indexHtml: string,
  { title, description, image }: PagePreview,
  { url, imageUrl }: PreviewUrls,
): string {
  const size = String(PREVIEW_IMAGE_SIZE);
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', 'Distrito Scout Cochabamba'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', imageUrl),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', size),
    meta('property', 'og:image:height', size),
    meta('property', 'og:image:alt', image.alt),
    meta('name', 'twitter:card', 'summary'),
  ].join('\n    ');
  const titleTag = /<title>[^<]*<\/title>/;
  if (!titleTag.test(indexHtml)) throw new Error('El index.html compilado no tiene <title>.');
  return indexHtml.replace(titleTag, () => tags);
}

function meta(attribute: 'name' | 'property', key: string, content: string): string {
  return `<meta ${attribute}="${key}" content="${escapeHtml(content)}">`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
