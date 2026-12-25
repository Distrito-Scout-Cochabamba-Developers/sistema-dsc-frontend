import type { BranchSource } from '../specialty-source.models';
import { CUBS_ARTS_EXPRESSION_CARDS } from './arts-expression.source';
import { CUBS_NATURE_CARDS } from './nature.source';
import { CUBS_SCIENCE_TECHNOLOGY_CARDS } from './science-technology.source';
import { CUBS_SERVICE_CARDS } from './service.source';
import { CUBS_SPORTS_CARDS } from './sports.source';

/** Fuente interna del catálogo de Lobatos. */
export const CUBS_SOURCE: BranchSource = {
  branch: 'CUBS',
  manual: 'Manual de Especialidades - Rama Lobatos.pdf',
  edition: 'Tercera edición, junio de 2024',
  categories: {
    'science-technology': CUBS_SCIENCE_TECHNOLOGY_CARDS,
    'arts-expression': CUBS_ARTS_EXPRESSION_CARDS,
    sports: CUBS_SPORTS_CARDS,
    service: CUBS_SERVICE_CARDS,
    nature: CUBS_NATURE_CARDS,
  },
};
