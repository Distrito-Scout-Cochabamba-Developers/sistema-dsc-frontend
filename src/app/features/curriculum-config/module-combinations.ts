import type { ModuleRequirementsDto } from './curriculum-config.models';

/** Reparto de obligatorios y voluntarios que completa el total de un nivel. */
export interface ModuleCombination {
  readonly mandatory: number;
  readonly voluntary: number;
}

/**
 * Combinaciones que completan el total de módulos del nivel: cada obligatorio por encima del mínimo
 * reemplaza a un voluntario.
 *
 * @param requirements - Criterio de módulos del nivel.
 * @returns De menos a más obligatorios; vacío si los elegibles de la línea no alcanzan el mínimo.
 */
export function moduleCombinations({
  totalModulesCount,
  minMandatoryModulesCount,
  eligibleInLineCount,
}: ModuleRequirementsDto): readonly ModuleCombination[] {
  const maxMandatory = Math.min(eligibleInLineCount, totalModulesCount);
  return Array.from(
    { length: Math.max(0, maxMandatory - minMandatoryModulesCount + 1) },
    (_, index) => {
      const mandatory = minMandatoryModulesCount + index;
      return { mandatory, voluntary: totalModulesCount - mandatory };
    },
  );
}
