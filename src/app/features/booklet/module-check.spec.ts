import { PRESENTABLE_CHECK } from './booklet.fixtures';
import type { ModuleCheckDto } from './booklet.models';
import { checkSelection } from './module-check';

describe('checkSelection', () => {
  it.each([
    ['ambos mínimos cubiertos', [10, 11], 1, 2, true],
    ['falta el total', [10], 1, 1, false],
    ['falta un obligatorio', [11], 0, 1, false],
    ['nada elegido', [], 0, 0, false],
  ])('%s', (_caso, ids, mandatoryCount, totalCount, meetsRequirement) => {
    const check = checkSelection(PRESENTABLE_CHECK, new Set(ids));

    expect(check.modules.map(({ moduleId }) => moduleId)).toEqual(ids);
    expect(check).toMatchObject({ mandatoryCount, totalCount, meetsRequirement });
  });

  it.each([
    [2, 10, true],
    [3, 9, true],
    [4, 8, true],
    [1, 11, false],
    [2, 9, false],
    [4, 7, false],
  ])('de 12 con mínimo de 2 obligatorios: %i + %i', (mandatory, voluntary, meetsRequirement) => {
    const modules: ModuleCheckDto['modules'] = Array.from({ length: 15 }, (_, index) => ({
      moduleId: index + 1,
      name: `Módulo ${index + 1}`,
      kind: index < 4 ? 'MANDATORY' : 'VOLUNTARY',
      approvalDate: '2027-05-10',
    }));
    const selected = [...modules.slice(0, mandatory), ...modules.slice(4, 4 + voluntary)];

    const check = checkSelection(
      { ...PRESENTABLE_CHECK, requirement: { minMandatory: 2, total: 12 }, modules },
      new Set(selected.map(({ moduleId }) => moduleId)),
    );

    expect(check.meetsRequirement).toBe(meetsRequirement);
  });

  it('el total no compensa los obligatorios que faltan', () => {
    const check = checkSelection(
      { ...PRESENTABLE_CHECK, requirement: { minMandatory: 2, total: 2 } },
      new Set([10, 11]),
    );

    expect(check.meetsRequirement).toBe(false);
  });

  it('sin requisito configurado no decide si cumple', () => {
    const check = checkSelection({ ...PRESENTABLE_CHECK, requirement: null }, new Set([10]));

    expect(check.meetsRequirement).toBeNull();
  });
});
