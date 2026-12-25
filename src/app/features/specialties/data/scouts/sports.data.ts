import type { Specialty } from '../../specialty.models';

/** Deportes de Exploradores, en el orden del manual. */
export const SCOUTS_SPORTS: readonly Specialty[] = [
  {
    id: 'scouts-atleta',
    slug: 'atleta',
    name: 'Atleta',
    branch: 'SCOUTS',
    category: 'sports',
    badge: 'atleta.svg',
    description:
      'Descubre el poder de la actividad física y cómo puede mejorar tu salud, fuerza y confianza. Aprende a entrenar de manera efectiva, a superar tus límites y a disfrutar de los beneficios de un estilo de vida activo y saludable.',
    keywords: ['correr', 'saltar', 'carreras', 'ejercicio', 'entrenar', 'competencias', 'pista'],
    requirements: [
      {
        id: 'fundamentos-del-entrenamiento',
        title: 'Conocimiento de Fundamentos Deportivos',
        text: 'Aprendo sobre los fundamentos del entrenamiento deportivo, incluyendo la importancia del calentamiento, estiramiento y enfriamiento, así como los principios básicos de nutrición e hidratación.',
      },
      {
        id: 'tres-actividades-fisicas',
        title: 'Participación en Actividades Físicas',
        text: 'Participo regularmente en al menos tres tipos diferentes de actividades físicas o deportes, como correr, nadar, ciclismo, fútbol, baloncesto o voleibol, durante un período mínimo de tres meses.',
      },
      {
        id: 'registro-de-progreso',
        title: 'Medición de Progreso',
        text: 'Mantengo un registro de mis actividades físicas, anotando tiempos, distancias y mejoras en mi rendimiento, y reflexiono sobre mi progreso y las áreas que necesito mejorar.',
      },
      {
        id: 'habilidades-en-dos-deportes',
        title: 'Demostración de Habilidades',
        text: 'Demuestro habilidades fundamentales en al menos dos deportes diferentes, como driblar en baloncesto, nadar estilos específicos en natación, o patear un balón en fútbol.',
      },
      {
        id: 'evento-deportivo',
        title: 'Organización de un Evento Deportivo',
        text: 'Planifico y organizo un evento deportivo para mi grupo o comunidad, como una carrera, un torneo o una exhibición de habilidades, promoviendo la participación y el espíritu deportivo.',
      },
      {
        id: 'beneficios-del-ejercicio',
        title: 'Conocimiento de la Importancia del Ejercicio',
        text: 'Investigo y presento sobre los beneficios físicos, mentales y sociales del ejercicio regular, y cómo una vida activa puede prevenir enfermedades y mejorar la calidad de vida.',
      },
    ],
  },
  {
    id: 'scouts-ciclista',
    slug: 'ciclista',
    name: 'Ciclista',
    branch: 'SCOUTS',
    category: 'sports',
    badge: 'ciclista.svg',
    description:
      'Descubre la libertad y la diversión de montar en bicicleta. Aprende a manejar tu bicicleta con confianza, a realizar mantenimientos básicos y a circular de manera segura por carreteras y senderos. Desarrolla tu resistencia y explora nuevos lugares sobre dos ruedas.',
    keywords: ['bicicleta', 'bici', 'pedalear', 'casco', 'ruedas', 'rutas', 'senderos'],
    requirements: [
      {
        id: 'partes-y-equipo-de-seguridad',
        title: 'Conocimiento de la Bicicleta y Equipo',
        text: 'Aprendo sobre las partes fundamentales de una bicicleta, como los frenos, las ruedas, la cadena y los engranajes, y el equipo de seguridad necesario, como el casco, las luces y los reflectores.',
      },
      {
        id: 'mantenimiento-basico',
        title: 'Mantenimiento Básico',
        text: 'Realizo tareas de mantenimiento básico, como inflar las llantas, ajustar los frenos, lubricar la cadena y cambiar una cámara de aire pinchada.',
      },
      {
        id: 'conduccion-segura',
        title: 'Técnicas de Conducción Segura',
        text: 'Practico técnicas de conducción segura, incluyendo señales manuales, frenar adecuadamente, y circular por diferentes tipos de terrenos y condiciones de tráfico.',
      },
      {
        id: 'normas-de-seguridad-vial',
        title: 'Seguridad Vial',
        text: 'Conozco y practico las normas de seguridad vial para ciclistas, incluyendo la importancia de seguir las señales de tráfico, respetar a los peatones y mantener una distancia segura de los vehículos.',
      },
      {
        id: 'ruta-de-diez-kilometros',
        title: 'Planificación y Ejecución de una Ruta',
        text: 'Planifico y ejecuto una ruta en bicicleta de al menos 10 kilómetros, utilizando un mapa y asegurándome de tener en cuenta la seguridad y las condiciones del terreno.',
      },
      {
        id: 'excursion-en-bicicleta',
        title: 'Participación en una Excursión en Bicicleta',
        text: 'Participo en una excursión en bicicleta con mi grupo, aplicando todas las habilidades y conocimientos aprendidos, y reflexionando sobre la experiencia.',
      },
    ],
  },
  {
    id: 'scouts-deportista',
    slug: 'deportista',
    name: 'Deportista',
    branch: 'SCOUTS',
    category: 'sports',
    badge: 'deportista.svg',
    description:
      'Descubre el poder del deporte y cómo puede mejorar tu salud, fuerza y confianza. Aprende a entrenar de manera efectiva, a trabajar en equipo y a disfrutar de los beneficios de un estilo de vida activo y saludable.',
    keywords: [
      'fútbol',
      'básquet',
      'voleibol',
      'pelota',
      'equipo',
      'cancha',
      'partidos',
      'entrenar',
    ],
    requirements: [
      {
        id: 'principios-del-entrenamiento',
        title: 'Conocimiento de Fundamentos Deportivos',
        text: 'Aprendo sobre los principios básicos del entrenamiento deportivo, incluyendo la importancia del calentamiento, estiramiento y enfriamiento, así como los principios de nutrición e hidratación para atletas.',
      },
      {
        id: 'tres-deportes-diferentes',
        title: 'Participación en Deportes',
        text: 'Participo regularmente en al menos tres deportes diferentes, como fútbol, baloncesto, atletismo, natación, voleibol o ciclismo, durante un período mínimo de tres meses.',
      },
      {
        id: 'registro-de-progreso',
        title: 'Medición de Progreso',
        text: 'Mantengo un registro de mis actividades deportivas, anotando tiempos, distancias, resultados de competencias y mejoras en mi rendimiento, y reflexiono sobre mi progreso y las áreas que necesito mejorar.',
      },
      {
        id: 'habilidades-en-dos-deportes',
        title: 'Demostración de Habilidades Deportivas',
        text: 'Demuestro habilidades fundamentales en al menos dos deportes diferentes, como driblar en baloncesto, nadar estilos específicos en natación o patear un balón en fútbol.',
      },
      {
        id: 'evento-deportivo',
        title: 'Organización de un Evento Deportivo',
        text: 'Planifico y organizo un evento deportivo para mi grupo o comunidad, como una carrera, un torneo o una exhibición de habilidades, promoviendo la participación, el trabajo en equipo y el espíritu deportivo.',
      },
      {
        id: 'beneficios-del-ejercicio',
        title: 'Conocimiento de la Importancia del Ejercicio',
        text: 'Investigo y presento sobre los beneficios físicos, mentales y sociales del ejercicio regular, y cómo una vida activa puede prevenir enfermedades y mejorar la calidad de vida.',
      },
    ],
  },
  {
    id: 'scouts-defensa-personal',
    slug: 'defensa-personal',
    name: 'Defensa Personal',
    branch: 'SCOUTS',
    category: 'sports',
    badge: 'defensa-personal.svg',
    description:
      'Aprende a protegerte a ti mismo y a los demás con confianza y responsabilidad. Descubre técnicas efectivas de autodefensa y desarrolla habilidades de seguridad personal que te ayudarán a manejar situaciones de riesgo de manera segura y controlada.',
    keywords: [
      'artes marciales',
      'karate',
      'judo',
      'taekwondo',
      'defenderse',
      'protegerse',
      'acoso',
    ],
    requirements: [
      {
        id: 'principios-de-defensa-personal',
        title: 'Introducción a la Defensa Personal',
        text: 'Aprendo sobre los principios básicos de la defensa personal, incluyendo la importancia de la prevención, la conciencia situacional y el control de la respiración.',
      },
      {
        id: 'cinco-tecnicas-de-defensa',
        title: 'Técnicas Básicas de Defensa',
        text: 'Practico al menos cinco técnicas básicas de defensa personal, como liberaciones de agarres, bloqueos, golpes y patadas, demostrando precisión y control.',
      },
      {
        id: 'respuesta-a-situaciones-de-riesgo',
        title: 'Situaciones de Riesgo y Respuestas Apropiadas',
        text: 'Discuto y practico cómo responder a diferentes situaciones de riesgo, como ataques físicos, acoso o amenazas, utilizando técnicas de desescalada y autodefensa.',
      },
      {
        id: 'tres-sesiones-con-instructor',
        title: 'Práctica con un Instructor Calificado',
        text: 'Participo en al menos tres sesiones de entrenamiento con un instructor calificado en defensa personal o artes marciales, aplicando las técnicas aprendidas en un entorno controlado.',
        safetyExcerpt:
          'al menos tres sesiones de entrenamiento con un instructor calificado en defensa personal o artes marciales, aplicando las técnicas aprendidas en un entorno controlado',
      },
      {
        id: 'estrategias-de-autoproteccion',
        title: 'Autoprotección y Seguridad Personal',
        text: 'Aprendo y aplico estrategias de autoprotección, como el uso de rutas seguras, la importancia de la comunicación y el uso de herramientas de defensa no letales.',
      },
      {
        id: 'concienciacion-sobre-autoproteccion',
        title: 'Proyecto de Concienciación',
        text: 'Organizo una actividad o presentación para mi grupo o comunidad sobre la importancia de la defensa personal y la seguridad, compartiendo lo aprendido y promoviendo la conciencia sobre la autoprotección.',
      },
    ],
  },
  {
    id: 'scouts-ecuestre',
    slug: 'ecuestre',
    name: 'Ecuestre',
    branch: 'SCOUTS',
    category: 'sports',
    badge: 'ecuestre.svg',
    description:
      'Descubre la conexión especial entre el jinete y el caballo mientras aprendes a montar y cuidar de estos majestuosos animales. Desarrolla habilidades de equitación y responsabilidad mientras disfrutas de la experiencia de trabajar y convivir con caballos.',
    keywords: [
      'caballos',
      'montar a caballo',
      'cabalgar',
      'jinete',
      'establo',
      'equitación',
      'animales',
    ],
    requirements: [
      {
        id: 'conocimiento-del-caballo',
        title: 'Conocimiento Básico del Caballo',
        text: 'Aprendo sobre las partes del cuerpo del caballo, su comportamiento y las necesidades básicas de cuidado, incluyendo alimentación, higiene y ejercicio.',
      },
      {
        id: 'cuidado-diario-del-caballo',
        title: 'Cuidado y Mantenimiento',
        text: 'Participo en las tareas diarias de cuidado de un caballo, como cepillado, limpieza de cascos y mantenimiento del equipo de equitación.',
      },
      {
        id: 'equipo-de-equitacion',
        title: 'Equipo de Equitación',
        text: 'Conozco y explico el uso adecuado del equipo de equitación, como la silla, la brida y las riendas, y aprendo a ajustarlo correctamente.',
      },
      {
        id: 'tecnicas-de-equitacion',
        title: 'Técnicas Básicas de Equitación',
        text: 'Practico técnicas básicas de equitación, incluyendo el montaje, la conducción a paso y trote, y la ejecución de giros y paradas controladas.',
      },
      {
        id: 'seguridad-al-montar',
        title: 'Seguridad en la Equitación',
        text: 'Aprendo y aplico normas de seguridad al montar y cuidar de los caballos, incluyendo el uso de equipo de protección personal y la evaluación de riesgos en el entorno de equitación.',
        safetyExcerpt: 'el uso de equipo de protección personal',
      },
      {
        id: 'clase-o-evento-ecuestre',
        title: 'Participación en una Clase o Evento Ecuestre',
        text: 'Participo en al menos una clase de equitación con un instructor calificado o en un evento ecuestre, aplicando las habilidades aprendidas y reflexionando sobre la experiencia.',
        safetyExcerpt:
          'al menos una clase de equitación con un instructor calificado o en un evento ecuestre',
      },
    ],
  },
  {
    id: 'scouts-natacion',
    slug: 'natacion',
    name: 'Natación',
    branch: 'SCOUTS',
    category: 'sports',
    badge: 'natacion.svg',
    description:
      'Sumérgete en el emocionante mundo de la natación y descubre cómo esta actividad puede mejorar tu salud, fuerza y confianza. Aprende diferentes estilos de natación, técnicas de seguridad y rescate, y disfruta de la libertad y diversión que ofrece el agua.',
    keywords: ['nadar', 'piscina', 'agua', 'crol', 'flotar', 'rescate', 'competencias'],
    requirements: [
      {
        id: 'fundamentos-de-la-natacion',
        title: 'Conocimiento Básico de la Natación',
        text: 'Aprendo sobre los fundamentos de la natación, incluyendo la importancia del calentamiento, la técnica de respiración y la seguridad en el agua.',
      },
      {
        id: 'tres-estilos-de-natacion',
        title: 'Estilos de Natación',
        text: 'Dominar al menos tres estilos de natación diferentes, como crol, espalda y braza, demostrando técnica y eficiencia en cada uno.',
      },
      {
        id: 'rescate-acuatico-basico',
        title: 'Rescate Acuático Básico',
        text: 'Aprendo y practico técnicas básicas de rescate acuático, como el nado de rescate, el remolque de una víctima y la realización de una entrada segura al agua para realizar un rescate.',
      },
      {
        id: 'normas-de-seguridad-acuatica',
        title: 'Seguridad Acuática',
        text: 'Conozco y aplico las normas de seguridad en piscinas y entornos acuáticos naturales, incluyendo la identificación de señales de peligro y la comprensión de las reglas de salvavidas.',
      },
      {
        id: 'competencia-o-evento',
        title: 'Participación en una Competencia o Evento de Natación',
        text: 'Participo en una competencia de natación, evento comunitario o demostración de habilidades, aplicando las técnicas aprendidas y reflexionando sobre la experiencia.',
      },
      {
        id: 'concienciacion-acuatica',
        title: 'Proyecto de Concienciación',
        text: 'Desarrollo un proyecto de concienciación sobre la seguridad acuática para mi grupo o comunidad, como una presentación, un folleto informativo o una campaña de redes sociales, promoviendo prácticas seguras en el agua.',
      },
    ],
  },
];
