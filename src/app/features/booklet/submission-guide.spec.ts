import { submissionGuide } from './submission-guide';

describe('submissionGuide', () => {
  it('distingue el contenido según el nivel y el número de envío', () => {
    const guides = [
      submissionGuide('IM I-II', 1, 1),
      submissionGuide('IM III', 1, 1),
      submissionGuide('IM I-II', 2, 1),
      submissionGuide('IM III', 2, 1),
    ].map((items) => items.join('|'));

    expect(new Set(guides).size).toBe(4);
  });

  it('un reenvío agrega las correcciones a las observaciones de la versión anterior', () => {
    const first = submissionGuide('IM I-II', 2, 1);
    const resend = submissionGuide('IM I-II', 2, 3);

    expect(resend).toHaveLength(first.length + 1);
    expect(resend[0]).toContain('2');
  });
});
