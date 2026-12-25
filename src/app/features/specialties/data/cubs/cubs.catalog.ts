import type { BranchCatalog } from '../../specialty.models';
import { CUBS_ARTS_EXPRESSION } from './arts-expression.data';
import { CUBS_NATURE } from './nature.data';
import { CUBS_SCIENCE_TECHNOLOGY } from './science-technology.data';
import { CUBS_SERVICE } from './service.data';
import { CUBS_SPORTS } from './sports.data';

/** Catálogo de Lobatos, con las categorías en el orden oficial del manual. */
export const CUBS_CATALOG: BranchCatalog = {
  branch: 'CUBS',
  categories: [
    {
      id: 'science-technology',
      name: 'Ciencias y Tecnología',
      specialties: CUBS_SCIENCE_TECHNOLOGY,
    },
    { id: 'arts-expression', name: 'Arte y Expresión', specialties: CUBS_ARTS_EXPRESSION },
    { id: 'sports', name: 'Deportes', specialties: CUBS_SPORTS },
    { id: 'service', name: 'Servicio a los Demás', specialties: CUBS_SERVICE },
    { id: 'nature', name: 'Vida en Naturaleza', specialties: CUBS_NATURE },
  ],
  aliases: [],
  retired: [],
};
