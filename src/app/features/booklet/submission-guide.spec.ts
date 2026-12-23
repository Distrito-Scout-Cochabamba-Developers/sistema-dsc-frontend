import { submissionGuide } from './submission-guide';

function ids(levelCode: string, number: number, version = 1): string[] {
  return submissionGuide(levelCode, number, version).map(({ id }) => id);
}

describe('submissionGuide', () => {
  it.each([
    ['IM I-II', 1, ['training-plan', 'interviews-1-2', 'complete-cycle', 'modules', 'advisor-reports']],
    ['IM III', 1, ['first-cycle-evaluated', 'second-cycle-planned']],
    ['IM I-II', 2, ['first-submission-corrections', 'cycle-evaluated', 'interview-3']],
    [
      'IM III',
      2,
      ['first-submission-corrections', 'second-cycle-evaluated', 'interview-3-after-second-cycle'],
    ],
  ])('%s, envío %i: indica el contenido que le corresponde', (levelCode, number, expected) => {
    expect(ids(levelCode, number)).toEqual(expected);
  });

  it.each(['IM I-II', 'IM III'])(
    'un reenvío de %s agrega las correcciones a la versión anterior',
    (levelCode) => {
      expect(ids(levelCode, 2, 3)).toEqual(['version-corrections', ...ids(levelCode, 2)]);
      expect(submissionGuide(levelCode, 2, 3)[0]?.text).toContain('2');
    },
  );
});
