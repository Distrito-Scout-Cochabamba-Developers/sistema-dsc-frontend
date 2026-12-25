/**
 * Modelos del catálogo público de especialidades.
 * El contenido vive versionado en `data/`; la fuente interna, en `sources/`, que la app no importa.
 */

/** Código de las ramas con catálogo publicado; coincide con el código de rama de la API. */
export type SpecialtyBranchCode = 'CUBS' | 'SCOUTS';

/** Identificador de categoría. El nombre visible y las especialidades dependen de cada rama. */
export type SpecialtyCategoryId =
  'science-technology' | 'arts-expression' | 'sports' | 'service' | 'nature';

/** Rama tal como se muestra y se escribe en las URL públicas. */
export interface SpecialtyBranch {
  readonly code: SpecialtyBranchCode;
  /** Segmento de URL (`lobatos`). */
  readonly slug: string;
  readonly name: string;
}

/** Condición, actividad o conocimiento exigido por el manual para obtener la especialidad. */
export interface SpecialtyRequirement {
  /**
   * Único en la ficha; describe el contenido, nunca la posición. Las marcas personales dependen de él.
   *
   * Reordenar, corregir o reformular sin cambiar el sentido conserva el id. Un cambio sustancial
   * exige un id nuevo, para que el requisito empiece sin marcar; el retirado no se reutiliza.
   */
  readonly id: string;
  /** Solo cuando el manual le pone título. */
  readonly title?: string;
  readonly text: string;
  /**
   * Fragmento literal de `text` que se resalta porque condiciona la actividad: supervisión,
   * instructor, equipo de protección o disponibilidad de un equipo. Practicar o aprender normas de
   * seguridad no se resalta: es el requisito mismo.
   */
  readonly safetyExcerpt?: string;
  /** Aclaración discreta cuando el original omite algo que afecta la comprensión. */
  readonly omissionNote?: string;
  /** Especialidades de la misma rama que este requisito exige haber obtenido de forma explícita. */
  readonly prerequisiteIds?: readonly string[];
}

/** Ficha de una especialidad oficial de una rama. */
export interface Specialty {
  /** Estable aunque cambien el nombre o la URL. */
  readonly id: string;
  /** Segmento de URL, único en la rama. */
  readonly slug: string;
  readonly name: string;
  readonly branch: SpecialtyBranchCode;
  readonly category: SpecialtyCategoryId;
  /** Archivo dentro de `public/assets/especialidades/<rama>/`. */
  readonly badge: string;
  readonly description: string;
  /** Palabras cotidianas que relacionan un interés con la especialidad. */
  readonly keywords: readonly string[];
  /** En el orden del manual. */
  readonly requirements: readonly SpecialtyRequirement[];
}

/** Categoría de una rama con sus especialidades en el orden del manual. */
export interface SpecialtyCategory {
  readonly id: SpecialtyCategoryId;
  readonly name: string;
  readonly specialties: readonly Specialty[];
}

/**
 * Dirección anterior de una ficha renombrada, para que los enlaces y QR ya repartidos sigan sirviendo.
 *
 * Lleva siempre a la dirección definitiva: si la ficha cambia otra vez, se actualizan también sus
 * alias previos en lugar de encadenarlos.
 */
export interface SpecialtyAlias {
  /** Segmento de URL que dejó de usarse. */
  readonly slug: string;
  /** Segmento actual de una ficha vigente o retirada de la misma rama. */
  readonly targetSlug: string;
}

/** Especialidad retirada oficialmente; solo queda el aviso en su dirección. */
export interface RetiredSpecialty {
  /** El que tenía la ficha; no se reutiliza. */
  readonly id: string;
  readonly slug: string;
  readonly name: string;
}

/** Catálogo completo de una rama, con las categorías en el orden del manual. */
export interface BranchCatalog {
  readonly branch: SpecialtyBranchCode;
  readonly categories: readonly SpecialtyCategory[];
  readonly aliases?: readonly SpecialtyAlias[];
  /** Fuera de `categories`, para que ningún listado las ofrezca como vigentes. */
  readonly retired?: readonly RetiredSpecialty[];
}

/** Ramas publicadas, en orden de edad. */
export const SPECIALTY_BRANCHES: readonly SpecialtyBranch[] = [
  { code: 'CUBS', slug: 'lobatos', name: 'Lobatos' },
  { code: 'SCOUTS', slug: 'exploradores', name: 'Exploradores' },
];
