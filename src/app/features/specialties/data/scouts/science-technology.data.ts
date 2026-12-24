import type { Specialty } from '../../specialty.models';

/** Ciencia y Tecnología de Exploradores, en el orden del manual. */
export const SCOUTS_SCIENCE_TECHNOLOGY: readonly Specialty[] = [
  {
    id: 'scouts-fotografo',
    slug: 'fotografo',
    name: 'Fotógrafo',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'fotografo.svg',
    description:
      'Captura momentos inolvidables y cuenta historias a través de tus fotografías. Aprende a usar una cámara, a componer imágenes impresionantes y a editar tus fotos para que reflejen tu visión artística. Descubre el poder de la fotografía para documentar, inspirar y comunicar.',
    keywords: [
      'fotografía',
      'fotos',
      'cámara',
      'celular',
      'imágenes',
      'edición de fotos',
      'retratos',
    ],
    requirements: [
      {
        id: 'conocimiento-de-la-camara',
        title: 'Conocimiento de la Cámara',
        text: 'Aprendo las funciones básicas de una cámara digital o de un smartphone, incluyendo el enfoque, la exposición y el balance de blancos.',
      },
      {
        id: 'composicion-fotografica',
        title: 'Composición Fotográfica',
        text: 'Practico los principios de composición fotográfica, como la regla de los tercios, el encuadre y el uso de la luz natural y artificial.',
      },
      {
        id: 'proyecto-tematico',
        title: 'Proyecto de Fotografía Temática',
        text: 'Realizo un proyecto fotográfico centrado en un tema específico, como la naturaleza, la vida urbana o los retratos, creando una serie coherente de al menos cinco fotos.',
      },
      {
        id: 'edicion-de-imagenes',
        title: 'Edición de Imágenes',
        text: 'Utilizo software de edición de fotos para mejorar y ajustar mis imágenes, experimentando con herramientas como el recorte, la corrección de color y los filtros.',
      },
      {
        id: 'cuidado-del-equipo',
        title: 'Cuidado del Equipo Fotográfico',
        text: 'Aprendo y practico métodos adecuados para el mantenimiento y cuidado del equipo fotográfico, asegurando su durabilidad y funcionamiento óptimo.',
      },
      {
        id: 'exposicion-de-fotografia',
        title: 'Exposición de Fotografía',
        text: 'Organizo una pequeña exposición de mis mejores fotografías para mi grupo, escuela o comunidad, explicando el proceso creativo detrás de cada imagen.',
      },
    ],
  },
];
