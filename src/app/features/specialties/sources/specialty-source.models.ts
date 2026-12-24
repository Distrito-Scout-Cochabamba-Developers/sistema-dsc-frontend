import type { SpecialtyBranchCode, SpecialtyCategoryId } from '../specialty.models';

/** Página física del PDF por identificador de especialidad. */
export type SpecialtyPages = Readonly<Record<string, number>>;

/**
 * Fuente interna de un catálogo, solo para cotejo.
 *
 * @remarks
 * Nada bajo `sources/` puede importarse desde la app: el manual y sus páginas no se publican.
 */
export interface BranchSource {
  readonly branch: SpecialtyBranchCode;
  readonly manual: string;
  readonly edition: string;
  readonly categories: Readonly<
    Record<SpecialtyCategoryId, { readonly expectedCount: number; readonly pages: SpecialtyPages }>
  >;
}
