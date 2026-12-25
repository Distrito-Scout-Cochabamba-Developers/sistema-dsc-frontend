import { badgeUrl, emblemUrl, specialtyPath } from './services/specialty-urls';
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
  readonly path: string;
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

/**
 * Vistas previas de `/especialidades`, de cada rama con fichas y de cada ficha publicada.
 *
 * @param catalogs - Catálogos que se publican juntos.
 */
export function listPagePreviews(catalogs: readonly BranchCatalog[]): readonly PagePreview[] {
  const branchPages = catalogs.flatMap(({ branch: code, categories }) => {
    const branch = SPECIALTY_BRANCHES.find((item) => item.code === code)!;
    const specialties = categories.flatMap((category) => category.specialties);
    if (specialties.length === 0) return [];
    return [
      {
        path: `/especialidades/${branch.slug}`,
        title: branchTitle(branch),
        description: `Insignias y requisitos de las especialidades de ${branch.name}.`,
        image: {
          source: emblemUrl(branch),
          alt: `Emblema de ${branch.name}`,
          background: EMBLEM_BACKGROUND[code],
        },
      },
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
    ];
  });
  return [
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
