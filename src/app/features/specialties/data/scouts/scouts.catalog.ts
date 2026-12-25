import type { BranchCatalog } from '../../specialty.models';
import { SCOUTS_ARTS_EXPRESSION } from './arts-expression.data';
import { SCOUTS_NATURE } from './nature.data';
import { SCOUTS_SCIENCE_TECHNOLOGY } from './science-technology.data';
import { SCOUTS_SERVICE } from './service.data';
import { SCOUTS_SPORTS } from './sports.data';

/** Catálogo de Exploradores, con las categorías en el orden oficial del manual. */
export const SCOUTS_CATALOG: BranchCatalog = {
  branch: 'SCOUTS',
  categories: [
    {
      id: 'science-technology',
      name: 'Ciencia y Tecnología',
      specialties: SCOUTS_SCIENCE_TECHNOLOGY,
    },
    {
      id: 'arts-expression',
      name: 'Arte, Expresión y Cultura',
      specialties: SCOUTS_ARTS_EXPRESSION,
    },
    { id: 'sports', name: 'Deportes', specialties: SCOUTS_SPORTS },
    { id: 'service', name: 'Servicio a los Demás', specialties: SCOUTS_SERVICE },
    { id: 'nature', name: 'Vida en Naturaleza', specialties: SCOUTS_NATURE },
  ],
  aliases: [],
  retired: [],
};
