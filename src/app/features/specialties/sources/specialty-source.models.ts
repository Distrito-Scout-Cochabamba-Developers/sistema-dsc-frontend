import type { SpecialtyBranchCode, SpecialtyCategoryId } from '../specialty.models';

/** Lo que el manual muestra de una ficha. */
export interface SourceCard {
  /** Página física del PDF. */
  readonly page: number;
  /** Cantidad de requisitos de la página. */
  readonly requirements: number;
}

/** Fichas de una categoría del manual por identificador de especialidad. */
export type SourceCards = Readonly<Record<string, SourceCard>>;

/**
 * Fuente interna de un catálogo, para cotejarlo y para impedir publicarlo incompleto.
 *
 * @remarks
 * Nada bajo `sources/` puede importarse desde la app: el manual y sus páginas no se publican.
 * Es el único lugar con los recuentos esperados; los totales por categoría y rama salen de aquí.
 */
export interface BranchSource {
  readonly branch: SpecialtyBranchCode;
  readonly manual: string;
  readonly edition: string;
  /** En el orden del manual. */
  readonly categories: Readonly<Record<SpecialtyCategoryId, SourceCards>>;
}
