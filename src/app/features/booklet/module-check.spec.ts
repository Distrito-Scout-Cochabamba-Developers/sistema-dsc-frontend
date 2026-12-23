import { PRESENTABLE_CHECK } from './booklet.fixtures';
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
