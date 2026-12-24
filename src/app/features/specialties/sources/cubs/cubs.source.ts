import type { BranchSource } from '../specialty-source.models';
import { CUBS_ARTS_EXPRESSION_PAGES } from './arts-expression.source';
import { CUBS_NATURE_PAGES } from './nature.source';
import { CUBS_SCIENCE_TECHNOLOGY_PAGES } from './science-technology.source';
import { CUBS_SERVICE_PAGES } from './service.source';
import { CUBS_SPORTS_PAGES } from './sports.source';

/** Fuente interna del catálogo de Lobatos. */
export const CUBS_SOURCE: BranchSource = {
  branch: 'CUBS',
  manual: 'Manual de Especialidades - Rama Lobatos.pdf',
  edition: 'Tercera edición, junio de 2024',
  categories: {
    'science-technology': { expectedCount: 12, pages: CUBS_SCIENCE_TECHNOLOGY_PAGES },
    'arts-expression': { expectedCount: 17, pages: CUBS_ARTS_EXPRESSION_PAGES },
    sports: { expectedCount: 6, pages: CUBS_SPORTS_PAGES },
    service: { expectedCount: 17, pages: CUBS_SERVICE_PAGES },
    nature: { expectedCount: 13, pages: CUBS_NATURE_PAGES },
  },
};
