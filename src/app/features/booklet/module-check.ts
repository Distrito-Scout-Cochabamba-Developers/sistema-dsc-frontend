import type { ModuleCheckDto } from './booklet.models';

/**
 * Cotejo de los módulos elegidos, con la misma regla que aplica la API al registrar el envío.
 *
 * @param presentable - Cotejo de la API con todos los módulos presentables.
 * @param selectedIds - Módulos que se van a presentar.
 * @returns El cotejo solo con esos módulos; sin requisito configurado, `meetsRequirement` es `null`.
 */
export function checkSelection(
  presentable: ModuleCheckDto,
  selectedIds: ReadonlySet<number>,
): ModuleCheckDto {
  const { requirement } = presentable;
  const modules = presentable.modules.filter(({ moduleId }) => selectedIds.has(moduleId));
  const mandatoryCount = modules.filter(({ kind }) => kind === 'MANDATORY').length;
  const totalCount = modules.length;
  return {
    ...presentable,
    modules,
    mandatoryCount,
    totalCount,
    meetsRequirement: requirement
      ? mandatoryCount >= requirement.minMandatory && totalCount >= requirement.total
      : null,
  };
}
