import type { BranchSource } from '../specialty-source.models';
import { SCOUTS_ARTS_EXPRESSION_PAGES } from './arts-expression.source';
import { SCOUTS_NATURE_PAGES } from './nature.source';
import { SCOUTS_SCIENCE_TECHNOLOGY_PAGES } from './science-technology.source';
import { SCOUTS_SERVICE_PAGES } from './service.source';
import { SCOUTS_SPORTS_PAGES } from './sports.source';

/** Fuente interna del catálogo de Exploradores. */
export const SCOUTS_SOURCE: BranchSource = {
  branch: 'SCOUTS',
  manual: 'Manual de Especialidades - Rama Exploradores.pdf',
  edition: 'Aprobado en junio de 2024',
  categories: {
    'science-technology': { expectedCount: 14, pages: SCOUTS_SCIENCE_TECHNOLOGY_PAGES },
    'arts-expression': { expectedCount: 19, pages: SCOUTS_ARTS_EXPRESSION_PAGES },
    sports: { expectedCount: 6, pages: SCOUTS_SPORTS_PAGES },
    service: { expectedCount: 15, pages: SCOUTS_SERVICE_PAGES },
    nature: { expectedCount: 20, pages: SCOUTS_NATURE_PAGES },
  },
};
