import type { BranchSource } from '../specialty-source.models';
import { SCOUTS_ARTS_EXPRESSION_CARDS } from './arts-expression.source';
import { SCOUTS_NATURE_CARDS } from './nature.source';
import { SCOUTS_SCIENCE_TECHNOLOGY_CARDS } from './science-technology.source';
import { SCOUTS_SERVICE_CARDS } from './service.source';
import { SCOUTS_SPORTS_CARDS } from './sports.source';

/** Fuente interna del catálogo de Exploradores. */
export const SCOUTS_SOURCE: BranchSource = {
  branch: 'SCOUTS',
  manual: 'Manual de Especialidades - Rama Exploradores.pdf',
  edition: 'Aprobado en junio de 2024',
  categories: {
    'science-technology': SCOUTS_SCIENCE_TECHNOLOGY_CARDS,
    'arts-expression': SCOUTS_ARTS_EXPRESSION_CARDS,
    sports: SCOUTS_SPORTS_CARDS,
    service: SCOUTS_SERVICE_CARDS,
    nature: SCOUTS_NATURE_CARDS,
  },
};
