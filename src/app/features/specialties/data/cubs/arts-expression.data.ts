import type { Specialty } from '../../specialty.models';

/** Arte y Expresión de Lobatos, en el orden del manual. */
export const CUBS_ARTS_EXPRESSION: readonly Specialty[] = [
  {
    id: 'cubs-fotografo',
    slug: 'fotografo',
    name: 'Fotógrafo',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'fotografo.svg',
    description:
      'Descubre el arte de capturar momentos especiales a través de la fotografía. Conviértete en un pequeño fotógrafo y aprende a usar tu cámara para crear imágenes increíbles que cuenten historias.',
    keywords: ['fotografía', 'fotos', 'cámara', 'imágenes', 'álbum', 'retratos'],
    requirements: [
      {
        id: 'partes-y-uso-de-la-camara',
        text: 'Aprendo sobre las partes básicas de una cámara y cómo usarla de manera segura.',
      },
      {
        id: 'diez-fotografias',
        text: 'Tomo al menos diez fotografías sobre diferentes temas, como la naturaleza, los animales, las personas y los objetos.',
      },
      {
        id: 'taller-de-fotografia',
        text: 'Participo en un taller de fotografía o una clase de arte, aprendiendo técnicas básicas de composición y enfoque.',
      },
      {
        id: 'fotografo-famoso',
        text: 'Investigo y presento sobre un fotógrafo famoso y su estilo de fotografía, compartiendo ejemplos de su trabajo.',
      },
      {
        id: 'album-o-presentacion',
        text: 'Creo un álbum o una presentación digital con mis mejores fotos, organizándolas por tema.',
      },
      {
        id: 'visita-a-exposicion',
        text: 'Visito una galería de arte, un museo o una exposición de fotografía y comparto lo que aprendí con mi grupo.',
      },
      {
        id: 'exhibicion-propia',
        text: 'Organizo una pequeña exhibición de mis fotos para mi familia, amigos o grupo, recibiendo retroalimentación sobre mi trabajo.',
      },
    ],
  },
];
