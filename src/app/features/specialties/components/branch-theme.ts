import type { SpecialtyBranchCode } from '../specialty.models';

/** Fondo y tinta oficiales de cada rama; los pares cumplen el contraste de texto. */
export const BRANCH_THEME: Readonly<Record<SpecialtyBranchCode, string>> = {
  CUBS: 'bg-dsc-secondary text-dsc-navy',
  SCOUTS: 'bg-branch-scouts text-white',
};
