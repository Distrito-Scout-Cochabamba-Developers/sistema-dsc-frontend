import type { Specialty } from '../../specialty.models';

/** Ciencia y Tecnología de Exploradores, en el orden del manual. */
export const SCOUTS_SCIENCE_TECHNOLOGY: readonly Specialty[] = [
  {
    id: 'scouts-aeromodelista',
    slug: 'aeromodelista',
    name: 'Aeromodelista',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'aeromodelista.svg',
    description:
      'Descubre el fascinante mundo del vuelo y eleva tus habilidades de construcción y diseño al construir modelos de aviones que desafían la gravedad. Aprende sobre la ciencia que permite a las aeronaves surcar los cielos y pon a prueba tu ingenio llevando tus propias creaciones al aire.',
    keywords: [
      'aviones',
      'volar',
      'planeador',
      'maquetas',
      'alas',
      'motores',
      'simulador de vuelo',
    ],
    requirements: [
      {
        id: 'fundamentos-de-aerodinamica',
        title: 'Fundamentos de Aerodinámica',
        text: 'Explora los principios básicos de la aerodinámica, aprendiendo cómo las fuerzas como la gravedad, el empuje, la resistencia y la elevación afectan el vuelo.',
      },
      {
        id: 'dos-modelos-de-aeronaves',
        title: 'Construcción de Modelos',
        text: 'Construye dos tipos de modelos de aeronaves, un planeador y un modelo propulsado, utilizando técnicas seguras y materiales adecuados.',
        safetyExcerpt: 'utilizando técnicas seguras',
      },
      {
        id: 'simulaciones-de-vuelo',
        title: 'Simulaciones de Vuelo',
        text: 'Utiliza software de simulación para diseñar y modificar modelos de aeronaves, entendiendo cómo los cambios en el diseño pueden afectar su desempeño en vuelo.',
      },
      {
        id: 'vuelos-de-prueba',
        title: 'Pruebas de Vuelo',
        text: 'Realiza vuelos de prueba con los modelos construidos, evaluando su desempeño y realizando ajustes basados en los resultados observados.',
      },
      {
        id: 'competencia-de-aeromodelismo',
        title: 'Competencia de Aeromodelismo',
        text: 'Participa en una competencia de aeromodelismo, aplicando tus habilidades y compartiendo experiencias con otros entusiastas del modelismo aéreo.',
      },
      {
        id: 'proyecto-innovador',
        title: 'Proyecto Innovador',
        text: 'Desarrolla un proyecto que incorpore elementos innovadores, como el uso de materiales reciclados o la integración de tecnología de energía renovable en tus modelos.',
      },
    ],
  },
  {
    id: 'scouts-arquitecto',
    slug: 'arquitecto',
    name: 'Arquitecto',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'arquitecto.svg',
    description:
      'Sumérgete en el mundo del diseño y la construcción y descubre cómo los arquitectos transforman ideas en edificios reales que usamos todos los días. Aprende a ver los espacios a tu alrededor de una manera totalmente nueva y piensa en cómo podrías mejorarlos.',
    keywords: ['casas', 'edificios', 'planos', 'maquetas', 'dibujar', 'diseño en 3d', 'construir'],
    requirements: [
      {
        id: 'conceptos-de-arquitectura',
        title: 'Introducción a la Arquitectura',
        text: 'Explora los conceptos básicos de la arquitectura, incluyendo diferentes estilos arquitectónicos y su función en la sociedad.',
      },
      {
        id: 'boceto-y-maqueta',
        title: 'Dibujo Básico y Maquetas',
        text: 'Dibuja un boceto simple de tu habitación o de un lugar que te guste y construye una pequeña maqueta usando materiales simples como cartón y pegamento.',
      },
      {
        id: 'visita-a-un-edificio',
        title: 'Visita Virtual o Real',
        text: 'Realiza una visita virtual o presencial a un edificio interesante en tu comunidad y describe qué te gusta y qué mejorarías de su diseño.',
      },
      {
        id: 'diseno-de-un-espacio',
        title: 'Proyecto de Diseño Sencillo',
        text: 'Diseña un pequeño espacio, como un jardín, una zona de juegos o una nueva disposición para una sala de clase, pensando en cómo hacerlo cómodo y atractivo.',
      },
      {
        id: 'diseno-en-3d',
        title: 'Uso de Software de Diseño Básico',
        text: 'Experimenta con una herramienta de diseño arquitectónico en línea gratuita para hacer un diseño simple y verlo en 3D.',
      },
      {
        id: 'arquitectura-sostenible',
        title: 'Discusión sobre Arquitectura Sostenible',
        text: 'Aprende sobre cómo la arquitectura puede ayudar al medio ambiente y propón una idea para hacer que los edificios sean más verdes.',
      },
    ],
  },
  {
    id: 'scouts-astronomo',
    slug: 'astronomo',
    name: 'Astrónomo',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'astronomo.svg',
    description:
      'Embárcate en un viaje cósmico para explorar las estrellas, los planetas y más allá. Descubre los misterios del universo, aprende cómo los astrónomos utilizan la tecnología para mirar las profundidades del espacio y sueña con las posibilidades infinitas que el cosmos ofrece.',
    keywords: [
      'estrellas',
      'planetas',
      'luna',
      'telescopio',
      'espacio',
      'constelaciones',
      'universo',
      'cielo de noche',
    ],
    requirements: [
      {
        id: 'objetos-celestes',
        title: 'Conceptos Básicos de Astronomía',
        text: 'Aprendo sobre los principales objetos celestes, como estrellas, planetas, cometas y galaxias, y cómo se mueven en el cielo.',
      },
      {
        id: 'uso-de-un-telescopio',
        title: 'Uso de un Telescopio',
        text: 'Aprendo a montar y usar un telescopio sencillo, observando al menos tres cuerpos celestes y registrando mis observaciones.',
      },
      {
        id: 'mapa-estelar',
        title: 'Mapa Estelar',
        text: 'Creo un mapa estelar básico del cielo nocturno de mi localidad, identificando y marcando constelaciones importantes.',
      },
      {
        id: 'fases-de-la-luna',
        title: 'Fases de la Luna',
        text: 'Observo y documento las fases de la Luna durante un mes, describiendo cómo cambia su apariencia desde mi observación.',
      },
      {
        id: 'investigacion-astronomica',
        title: 'Proyecto de Investigación',
        text: 'Elijo un tema de interés relacionado con la astronomía (como los agujeros negros, las estrellas de neutrones o los exoplanetas) y realizo una pequeña investigación, presentando mis hallazgos en forma de presentación o póster.',
      },
      {
        id: 'noche-de-observacion',
        title: 'Noche de Observación',
        text: 'Organizo o participo en una noche de observación astronómica con mi grupo, compartiendo conocimientos y utilizando diferentes herramientas para explorar el cielo.',
      },
    ],
  },
  {
    id: 'scouts-computacion',
    slug: 'computacion',
    name: 'Computación',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'computacion.svg',
    description:
      'Adéntrate en el fascinante mundo de la tecnología y descubre cómo las computadoras transforman nuestras vidas. Aprende a programar, resolver problemas y crear tus propios proyectos digitales mientras te preparas para un futuro lleno de posibilidades tecnológicas.',
    keywords: [
      'computadora',
      'programar',
      'internet',
      'scratch',
      'páginas web',
      'aplicaciones',
      'teclado',
      'contraseñas',
    ],
    requirements: [
      {
        id: 'partes-de-la-computadora',
        title: 'Conocimiento de Hardware',
        text: 'Identifico y explico las funciones de las principales partes de una computadora, incluyendo el procesador, la memoria, el disco duro y los periféricos.',
      },
      {
        id: 'uso-de-software-basico',
        title: 'Uso de Software Básico',
        text: 'Demuestro habilidades en el uso de aplicaciones básicas de productividad, como procesadores de texto, hojas de cálculo y programas de presentaciones.',
      },
      {
        id: 'proyecto-de-programacion-visual',
        title: 'Introducción a la Programación',
        text: 'Utilizo una plataforma de programación visual como Scratch para crear un pequeño proyecto interactivo, como un juego o una animación.',
      },
      {
        id: 'seguridad-en-internet',
        title: 'Seguridad en Internet',
        text: 'Conozco y practico las reglas básicas de seguridad en línea, incluyendo la creación de contraseñas seguras, la protección de información personal y la identificación de sitios web seguros.',
        safetyExcerpt:
          'practico las reglas básicas de seguridad en línea, incluyendo la creación de contraseñas seguras, la protección de información personal y la identificación de sitios web seguros',
      },
      {
        id: 'solucion-de-problemas-informaticos',
        title: 'Resolución de Problemas Informáticos',
        text: 'Aprendo y aplico técnicas básicas para solucionar problemas comunes de hardware y software, como la conexión de dispositivos, la instalación de programas y la resolución de errores.',
      },
      {
        id: 'proyecto-digital',
        title: 'Proyecto de Innovación Digital',
        text: 'Desarrollo un proyecto digital que combine varias habilidades aprendidas, como un blog, un sitio web simple o una aplicación básica, y presento el proyecto a mi grupo.',
      },
    ],
  },
  {
    id: 'scouts-constructor',
    slug: 'constructor',
    name: 'Constructor',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'constructor.svg',
    description:
      'Despierta tu creatividad y habilidades manuales mientras aprendes a construir estructuras y objetos útiles con tus propias manos. Desde pequeños proyectos hasta grandes creaciones, descubre cómo el mundo de la construcción combina ingenio, precisión y trabajo en equipo.',
    keywords: [
      'construir',
      'herramientas',
      'martillo',
      'madera',
      'casas',
      'reparar',
      'pintar',
      'ladrillos',
    ],
    requirements: [
      {
        id: 'conocimiento-de-herramientas',
        title: 'Conocimiento de Herramientas',
        text: 'Identifico y explico el uso adecuado de las herramientas básicas de construcción, como martillos, sierras, taladros y niveles.',
      },
      {
        id: 'proyecto-de-carpinteria-basica',
        title: 'Proyecto de Carpintería Básica',
        text: 'Diseño y construyo un proyecto sencillo de carpintería, como una caja, un estante o un taburete, utilizando técnicas seguras y materiales adecuados.',
        safetyExcerpt: 'utilizando técnicas seguras',
      },
      {
        id: 'seguridad-en-el-taller',
        title: 'Seguridad en el Taller',
        text: 'Aprendo y practico las normas de seguridad en el uso de herramientas y en el taller, incluyendo el uso de equipo de protección personal y el mantenimiento de un área de trabajo ordenada.',
        safetyExcerpt:
          'practico las normas de seguridad en el uso de herramientas y en el taller, incluyendo el uso de equipo de protección personal',
      },
      {
        id: 'estructura-pequena',
        title: 'Construcción de una Estructura Pequeña',
        text: 'Colaboro con otros exploradores para diseñar y construir una estructura pequeña, como un cobertizo, una casa para pájaros o una caseta para el jardín.',
      },
      {
        id: 'renovacion-o-reparacion',
        title: 'Proyecto de Renovación o Reparación',
        text: 'Participo en un proyecto de renovación o reparación, aprendiendo técnicas para restaurar o mejorar una estructura existente, como pintar, reparar una cerca o instalar una estantería.',
      },
      {
        id: 'construccion-sostenible',
        title: 'Innovación en Construcción',
        text: 'Investigo y presento nuevas técnicas o materiales de construcción sostenibles, como el uso de bambú, materiales reciclados o métodos de construcción ecológica.',
      },
    ],
  },
  {
    id: 'scouts-electricista',
    slug: 'electricista',
    name: 'Electricista',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'electricista.svg',
    description:
      'Descubre el fascinante mundo de la electricidad y aprende cómo los sistemas eléctricos dan vida a nuestros hogares y dispositivos. Desde circuitos simples hasta proyectos prácticos, desarrolla habilidades que combinan ingenio y precisión, y asegúrate de hacerlo siempre con seguridad.',
    keywords: [
      'electricidad',
      'luz',
      'cables',
      'circuitos',
      'focos',
      'pilas',
      'enchufes',
      'paneles solares',
    ],
    requirements: [
      {
        id: 'conceptos-de-electricidad',
        title: 'Conceptos Básicos de Electricidad',
        text: 'Aprendo sobre los conceptos básicos de electricidad, incluyendo corriente, voltaje y resistencia, y cómo estos principios se aplican en circuitos eléctricos.',
      },
      {
        id: 'herramientas-y-seguridad',
        title: 'Herramientas y Seguridad',
        text: 'Identifico y explico el uso adecuado de las herramientas básicas de electricidad y las normas de seguridad esenciales al trabajar con electricidad.',
      },
      {
        id: 'tres-circuitos-simples',
        title: 'Construcción de Circuitos Simples',
        text: 'Diseño y construyo al menos tres circuitos eléctricos simples, como un circuito en serie, un circuito en paralelo y un circuito con interruptor.',
      },
      {
        id: 'proyecto-electrico-basico',
        title: 'Proyecto Eléctrico Básico',
        text: 'Realizo un proyecto eléctrico sencillo, como una lámpara de escritorio, una alarma básica o un dispositivo que funcione con baterías, siguiendo un esquema y aplicando técnicas seguras.',
        safetyExcerpt: 'aplicando técnicas seguras',
      },
      {
        id: 'diagnostico-y-reparacion',
        title: 'Diagnóstico y Reparación',
        text: 'Aprendo y aplico técnicas básicas para diagnosticar y reparar problemas comunes en circuitos eléctricos, como cortocircuitos o conexiones sueltas.',
      },
      {
        id: 'energias-renovables',
        title: 'Energía Sostenible',
        text: 'Investigo y presento un proyecto sobre energías renovables y cómo se pueden aplicar en sistemas eléctricos, como paneles solares o generadores eólicos.',
      },
    ],
  },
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
  {
    id: 'scouts-gamer',
    slug: 'gamer',
    name: 'Gamer',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'gamer.svg',
    description:
      'Sumérgete en el emocionante mundo de los videojuegos, donde la estrategia, la creatividad y el trabajo en equipo se unen. Aprende a jugar de manera responsable, a desarrollar tus habilidades de análisis y a crear tus propios juegos. ¡Descubre cómo los videojuegos pueden ser una herramienta para el aprendizaje y la diversión!',
    keywords: [
      'videojuegos',
      'jugar',
      'consola',
      'celular',
      'computadora',
      'crear juegos',
      'scratch',
      'torneos',
    ],
    requirements: [
      {
        id: 'historia-de-los-videojuegos',
        title: 'Historia de los Videojuegos',
        text: 'Investigo y presento un informe sobre la evolución de los videojuegos, destacando juegos clave y avances tecnológicos importantes.',
      },
      {
        id: 'analisis-de-tres-generos',
        title: 'Análisis de Juegos',
        text: 'Analizo y discuto las mecánicas y estrategias de al menos tres géneros diferentes de videojuegos, como juegos de estrategia, aventura y deportes.',
      },
      {
        id: 'creacion-de-un-minijuego',
        title: 'Creación de un Minijuego',
        text: 'Utilizo una plataforma de programación visual, como Scratch o Tynker, para diseñar y crear un minijuego, demostrando creatividad y comprensión de la lógica de los juegos.',
      },
      {
        id: 'plan-de-juego-responsable',
        title: 'Juego Responsable',
        text: 'Desarrollo y sigo un plan personal para el juego responsable, que incluye horarios definidos para jugar, descansos frecuentes y el balance con otras actividades como el estudio y el ejercicio.',
      },
      {
        id: 'evento-de-juegos',
        title: 'Participación en un Evento de Juegos',
        text: 'Organizo o participo en una actividad de juegos con amigos o mi manada, practicando el juego limpio y la deportividad, y discutiendo después sobre la experiencia y lo que cada uno aprendió sobre el trabajo en equipo y el respeto a los demás.',
      },
      {
        id: 'impacto-de-los-videojuegos',
        title: 'Reflexión sobre el Impacto del Juego',
        text: 'Escribo sobre cómo los videojuegos afectan mi vida y cómo puedo usarlos de manera que beneficien mi desarrollo personal y social, reflexionando sobre sus efectos positivos y negativos.',
      },
    ],
  },
  {
    id: 'scouts-quimico',
    slug: 'quimico',
    name: 'Químico',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'quimico.svg',
    description:
      'Descubre los secretos de la materia y sus transformaciones mientras te adentras en el mundo de la química. Aprende a realizar experimentos seguros y emocionantes, explora cómo los elementos se combinan para formar nuevas sustancias y entiende cómo la química impacta nuestra vida diaria.',
    keywords: [
      'experimentos',
      'laboratorio',
      'mezclas',
      'cristales',
      'ciencia',
      'átomos',
      'reacciones',
      'tubos de ensayo',
    ],
    requirements: [
      {
        id: 'conceptos-de-quimica',
        title: 'Conceptos Básicos de Química',
        text: 'Aprendo sobre los conceptos fundamentales de la química, incluyendo los estados de la materia, átomos, moléculas y reacciones químicas.',
      },
      {
        id: 'seguridad-en-el-laboratorio',
        title: 'Seguridad en el Laboratorio',
        text: 'Conozco y practico las normas de seguridad en el laboratorio, incluyendo el uso adecuado de equipos de protección personal y el manejo seguro de sustancias químicas.',
        safetyExcerpt:
          'practico las normas de seguridad en el laboratorio, incluyendo el uso adecuado de equipos de protección personal y el manejo seguro de sustancias químicas',
      },
      {
        id: 'tres-experimentos-simples',
        title: 'Realización de Experimentos Simples',
        text: 'Realizo al menos tres experimentos químicos simples, como la creación de cristales, una reacción de bicarbonato de sodio y vinagre, y un experimento de cambio de color usando indicadores.',
      },
      {
        id: 'investigacion-de-quimica',
        title: 'Proyecto de Investigación',
        text: 'Investigo y presento un proyecto sobre un tema de química que me interese, como la química de los alimentos, los materiales plásticos o la química ambiental.',
      },
      {
        id: 'quimica-en-la-vida-diaria',
        title: 'Aplicaciones de la Química en la Vida Diaria',
        text: 'Identifico y explico cómo la química se aplica en la vida cotidiana, describiendo al menos tres ejemplos prácticos, como la cocina, los productos de limpieza y la medicina.',
      },
      {
        id: 'actividad-comunitaria-de-quimica',
        title: 'Participación en una Actividad Química Comunitaria',
        text: 'Participo en una actividad comunitaria que implique la química, como una feria de ciencias, un taller educativo o una campaña de concienciación sobre el reciclaje y el manejo de residuos químicos.',
      },
    ],
  },
  {
    id: 'scouts-meteorologo',
    slug: 'meteorologo',
    name: 'Meteorólogo',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'meteorologo.svg',
    description:
      'Explora los misterios del clima y aprende cómo predecir el tiempo. Desde observar las nubes hasta entender las tormentas, descubre cómo los meteorólogos estudian la atmósfera para ayudarnos a planificar nuestro día a día y protegernos de fenómenos extremos.',
    keywords: [
      'clima',
      'lluvia',
      'nubes',
      'tormentas',
      'viento',
      'temperatura',
      'pronóstico',
      'termómetro',
    ],
    requirements: [
      {
        id: 'elementos-del-clima',
        title: 'Conceptos Básicos de Meteorología',
        text: 'Aprendo sobre los elementos fundamentales del clima, incluyendo temperatura, presión atmosférica, humedad, vientos y precipitaciones.',
      },
      {
        id: 'registro-diario-del-clima',
        title: 'Observación del Clima',
        text: 'Registro observaciones diarias del clima durante al menos dos semanas, anotando la temperatura, la humedad, el tipo de nubes y otros fenómenos meteorológicos.',
      },
      {
        id: 'instrumentos-meteorologicos',
        title: 'Construcción y Uso de Instrumentos Meteorológicos',
        text: 'Construyo y utilizo instrumentos meteorológicos simples, como un termómetro, un barómetro y un anemómetro, para medir y registrar datos climáticos.',
      },
      {
        id: 'pronostico-del-tiempo',
        title: 'Elaboración de un Pronóstico del Tiempo',
        text: 'Utilizo los datos recogidos y la observación del clima para elaborar un pronóstico del tiempo a corto plazo para mi área local.',
      },
      {
        id: 'investigacion-de-un-fenomeno',
        title: 'Proyecto de Investigación sobre Fenómenos Meteorológicos',
        text: 'Investigo un fenómeno meteorológico específico, como huracanes, tornados o el efecto invernadero, y presento mis hallazgos a mi grupo.',
      },
      {
        id: 'concienciacion-climatica',
        title: 'Participación en una Actividad de Concienciación Climática',
        text: 'Participo en una actividad comunitaria que promueva la concienciación sobre el cambio climático y sus efectos, como una campaña de plantación de árboles o un taller educativo.',
      },
    ],
  },
  {
    id: 'scouts-mecanico',
    slug: 'mecanico',
    name: 'Mecánico',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'mecanico.svg',
    description:
      'Adéntrate en el mundo de la mecánica y descubre cómo funcionan los motores y las máquinas que nos rodean. Aprende a realizar mantenimientos básicos, a diagnosticar problemas y a mantener en óptimas condiciones vehículos y equipos, desarrollando habilidades prácticas y técnicas esenciales.',
    keywords: [
      'autos',
      'motos',
      'motores',
      'herramientas',
      'reparar',
      'llantas',
      'máquinas',
      'taller',
    ],
    requirements: [
      {
        id: 'conceptos-de-mecanica',
        title: 'Conceptos Básicos de Mecánica',
        text: 'Aprendo sobre los principios fundamentales de la mecánica, incluyendo el funcionamiento de motores de combustión interna y las principales partes de un vehículo.',
      },
      {
        id: 'herramientas-y-seguridad',
        title: 'Herramientas y Seguridad',
        text: 'Identifico y explico el uso adecuado de las herramientas básicas de mecánica y practico las normas de seguridad esenciales al trabajar con vehículos y maquinaria.',
        safetyExcerpt:
          'practico las normas de seguridad esenciales al trabajar con vehículos y maquinaria',
      },
      {
        id: 'mantenimiento-del-vehiculo',
        title: 'Mantenimiento Básico del Vehículo',
        text: 'Realizo tareas de mantenimiento básico, como cambiar el aceite, revisar y ajustar los niveles de líquidos, y verificar la presión de los neumáticos.',
      },
      {
        id: 'diagnostico-de-problemas',
        title: 'Diagnóstico de Problemas Comunes',
        text: 'Aprendo a diagnosticar y solucionar problemas mecánicos comunes, como una batería descargada, frenos desgastados o luces defectuosas.',
      },
      {
        id: 'proyecto-de-reparacion',
        title: 'Proyecto de Reparación',
        text: 'Participo en un proyecto de reparación, ayudando a reparar o restaurar una parte específica de un vehículo, como el sistema de frenos, el sistema de dirección o el sistema eléctrico.',
      },
      {
        id: 'mecanica-sostenible',
        title: 'Innovación y Sostenibilidad',
        text: 'Investigo y presento sobre nuevas tecnologías en mecánica y automoción que promuevan la sostenibilidad, como los vehículos eléctricos, híbridos y las prácticas de mantenimiento ecológico.',
      },
    ],
  },
  {
    id: 'scouts-redes-sociales',
    slug: 'redes-sociales',
    name: 'Redes Sociales',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'redes-sociales.svg',
    description:
      'Sumérgete en el mundo de las redes sociales y descubre cómo puedes usar estas plataformas para conectarte, compartir y aprender de manera segura y responsable. Aprende a crear contenido atractivo, a gestionar tu presencia en línea y a utilizar las redes sociales para hacer una diferencia positiva en tu comunidad.',
    keywords: [
      'internet',
      'tiktok',
      'instagram',
      'facebook',
      'publicar',
      'videos',
      'celular',
      'privacidad',
    ],
    requirements: [
      {
        id: 'conocimiento-de-las-redes',
        title: 'Conocimiento de las Redes Sociales',
        text: 'Aprendo sobre las principales redes sociales (como Instagram, Twitter, TikTok y Facebook), sus características y cómo se utilizan de manera efectiva.',
      },
      {
        id: 'seguridad-y-privacidad',
        title: 'Seguridad y Privacidad en Línea',
        text: 'Conozco y practico las normas básicas de seguridad en línea, incluyendo la creación de contraseñas seguras, la protección de información personal y la configuración de privacidad en las plataformas sociales.',
        safetyExcerpt:
          'practico las normas básicas de seguridad en línea, incluyendo la creación de contraseñas seguras, la protección de información personal y la configuración de privacidad en las plataformas sociales',
      },
      {
        id: 'contenido-atractivo',
        title: 'Creación de Contenido Atractivo',
        text: 'Diseño y creo contenido visual y textual atractivo para una red social, aprendiendo a utilizar herramientas de edición de fotos y videos.',
      },
      {
        id: 'calendario-de-contenidos',
        title: 'Planificación y Publicación de Contenidos',
        text: 'Desarrolla un calendario de contenidos para una semana, planificando qué publicar y cuándo, para mantener una presencia en línea activa y organizada.',
      },
      {
        id: 'campana-de-impacto-positivo',
        title: 'Campaña de Impacto Positivo',
        text: 'Organizo una campaña en redes sociales para promover una causa positiva en mi comunidad, como el reciclaje, la salud mental o la solidaridad, y analizo los resultados obtenidos.',
      },
      {
        id: 'uso-responsable-de-redes',
        title: 'Reflexión sobre el Uso Responsable de las Redes Sociales',
        text: 'Reflexiono sobre cómo el uso de las redes sociales puede afectar mi vida y la de los demás, escribiendo sobre las ventajas y desafíos de las plataformas sociales y proponiendo maneras de utilizarlas de forma saludable y constructiva.',
      },
    ],
  },
  {
    id: 'scouts-robotica',
    slug: 'robotica',
    name: 'Robótica',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'robotica.svg',
    description:
      'Adéntrate en el mundo de la robótica y descubre cómo combinar mecánica, electrónica y programación para crear robots que pueden realizar tareas increíbles. Aprende a diseñar, construir y programar tus propios robots, y explora las aplicaciones prácticas y divertidas de la robótica en la vida diaria.',
    keywords: [
      'robot',
      'programar',
      'sensores',
      'electrónica',
      'armar',
      'scratch',
      'inventos',
      'máquinas',
    ],
    requirements: [
      {
        id: 'componentes-de-un-robot',
        title: 'Fundamentos de Robótica',
        text: 'Aprendo sobre los componentes básicos de un robot, incluyendo sensores, actuadores, controladores y fuentes de energía.',
      },
      {
        id: 'herramientas-y-seguridad',
        title: 'Herramientas y Seguridad',
        text: 'Identifico y explico el uso adecuado de herramientas básicas de construcción y practico las normas de seguridad al trabajar con componentes electrónicos y mecánicos.',
        safetyExcerpt:
          'practico las normas de seguridad al trabajar con componentes electrónicos y mecánicos',
      },
      {
        id: 'robot-simple',
        title: 'Diseño y Construcción de un Robot Simple',
        text: 'Diseño y construyo un robot simple utilizando un kit de robótica educativo, asegurándome de que pueda realizar una tarea básica, como moverse en línea recta o evitar obstáculos.',
      },
      {
        id: 'programacion-de-robots',
        title: 'Programación de Robots',
        text: 'Utilizo una plataforma de programación visual, como Blockly o Scratch, para programar mi robot y enseñarle a realizar tareas específicas.',
      },
      {
        id: 'proyecto-de-innovacion',
        title: 'Proyecto de Innovación en Robótica',
        text: 'Desarrollo un proyecto de robótica que combine varias habilidades aprendidas, como la creación de un robot que siga una línea, un brazo robótico que levante objetos o un robot que responda',
        omissionNote:
          'La frase queda incompleta: no dice a qué debe responder el robot. Pregunta a tu dirigente.',
      },
    ],
  },
  {
    id: 'scouts-plomero',
    slug: 'plomero',
    name: 'Plomero',
    branch: 'SCOUTS',
    category: 'science-technology',
    badge: 'plomero.svg',
    description:
      'Descubre cómo mantener y reparar los sistemas de agua que usamos todos los días. Aprende a manejar herramientas, solucionar problemas y realizar reparaciones básicas que pueden hacer una gran diferencia en tu hogar y comunidad.',
    keywords: [
      'agua',
      'cañerías',
      'tuberías',
      'grifos',
      'fugas',
      'herramientas',
      'baño',
      'reparar',
    ],
    requirements: [
      {
        id: 'componentes-de-plomeria',
        title: 'Conceptos Básicos de Plomería',
        text: 'Aprendo sobre los componentes fundamentales de un sistema de plomería, incluyendo tuberías, válvulas, sifones y grifos.',
      },
      {
        id: 'herramientas-y-seguridad',
        title: 'Herramientas y Seguridad',
        text: 'Identifico y explico el uso adecuado de las herramientas básicas de plomería y practico las normas de seguridad esenciales al trabajar con sistemas de agua.',
        safetyExcerpt:
          'practico las normas de seguridad esenciales al trabajar con sistemas de agua',
      },
      {
        id: 'reparaciones-basicas',
        title: 'Reparaciones Básicas',
        text: 'Realizo reparaciones básicas, como reparar una fuga de agua, destapar un desagüe y reemplazar un grifo o una válvula.',
      },
      {
        id: 'instalacion-de-componentes',
        title: 'Instalación de Componentes de Plomería',
        text: 'Aprendo a instalar componentes simples de plomería, como una llave de paso, un fregadero o un inodoro, siguiendo las instrucciones y prácticas seguras.',
        safetyExcerpt: 'siguiendo las instrucciones y prácticas seguras',
      },
      {
        id: 'mantenimiento-de-un-sistema',
        title: 'Proyecto de Mantenimiento de Agua',
        text: 'Participo en un proyecto que implique el mantenimiento de un sistema de agua, como revisar y limpiar las tuberías o instalar un sistema de recolección de agua de lluvia.',
      },
      {
        id: 'conservacion-del-agua',
        title: 'Sostenibilidad y Conservación del Agua',
        text: 'Investigo y presento sobre prácticas sostenibles y tecnologías de conservación del agua, como el uso de aireadores en grifos, sistemas de riego eficientes y la reutilización de aguas grises.',
      },
    ],
  },
];
