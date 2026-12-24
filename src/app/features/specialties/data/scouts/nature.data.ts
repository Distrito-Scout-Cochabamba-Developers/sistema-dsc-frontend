import type { Specialty } from '../../specialty.models';

/** Vida en Naturaleza de Exploradores, en el orden del manual. */
export const SCOUTS_NATURE: readonly Specialty[] = [
  {
    id: 'scouts-acechador',
    slug: 'acechador',
    name: 'Acechador',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'acechador.svg',
    description:
      'Desarrolla tus habilidades de observación y aprende a moverte sigilosamente en la naturaleza. Descubre cómo acechar y observar a los animales sin ser detectado, y entiende la importancia de respetar y conservar el entorno natural.',
    keywords: ['sigilo', 'camuflaje', 'esconderse', 'animales', 'huellas', 'rastros', 'silencio'],
    requirements: [
      {
        id: 'tecnicas-de-observacion',
        title: 'Habilidades de Observación',
        text: 'Aprendo y practico técnicas de observación, incluyendo el uso de binoculares y cámaras, y la identificación de señales y rastros de animales en su hábitat natural.',
      },
      {
        id: 'tecnicas-de-sigilo',
        title: 'Técnicas de Sigilo',
        text: 'Practico técnicas de sigilo para moverme sin ser detectado en diferentes tipos de terreno, aprendiendo a caminar en silencio, a usar la cobertura natural y a evitar dejar rastros.',
      },
      {
        id: 'diez-plantas-y-diez-animales',
        title: 'Identificación de Flora y Fauna',
        text: 'Investigo y aprendo a identificar al menos diez especies de plantas y diez especies de animales locales, comprendiendo su comportamiento, hábitat y el papel que desempeñan en el ecosistema.',
      },
      {
        id: 'refugio-temporal',
        title: 'Construcción de Refugios Naturales',
        text: 'Construyo un refugio temporal utilizando materiales naturales y técnicas de bajo impacto ambiental, asegurándome de dejar el menor rastro posible.',
      },
      {
        id: 'proyecto-de-conservacion',
        title: 'Proyecto de Conservación',
        text: 'Desarrollo y participo en un proyecto de conservación de la naturaleza, como la recolección de basura en un área natural, la plantación de árboles o la restauración de hábitats.',
      },
      {
        id: 'dos-jornadas-de-observacion',
        title: 'Jornadas de Observación',
        text: 'Realizo al menos dos jornadas de observación en diferentes entornos naturales, documentando mis observaciones y reflexionando sobre la importancia de la conservación y el respeto por la vida silvestre.',
      },
    ],
  },
  {
    id: 'scouts-acuarista',
    slug: 'acuarista',
    name: 'Acuarista',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'acuarista.svg',
    description:
      'Sumérgete en el fascinante mundo de los acuarios y aprende a crear y mantener un ecosistema acuático saludable. Descubre cómo cuidar a los peces y otras criaturas acuáticas, y cómo mantener el equilibrio en su hábitat para asegurar su bienestar.',
    keywords: ['peces', 'pecera', 'acuario', 'agua', 'mascotas', 'plantas acuáticas'],
    requirements: [
      {
        id: 'componentes-del-acuario',
        title: 'Conocimiento de los Componentes del Acuario',
        text: 'Aprendo sobre los diferentes componentes de un acuario, incluyendo el tanque, el sistema de filtración, la iluminación, el calentador y los sustratos, y su importancia para mantener un ambiente saludable.',
      },
      {
        id: 'cinco-especies-de-peces',
        title: 'Selección y Cuidado de Peces',
        text: 'Investigo y elijo al menos cinco especies de peces adecuadas para un acuario doméstico, aprendiendo sobre sus necesidades específicas de alimentación, temperatura y comportamiento.',
      },
      {
        id: 'montaje-del-acuario',
        title: 'Montaje y Mantenimiento del Acuario',
        text: 'Participo en el montaje de un acuario, incluyendo la instalación del equipo necesario, la adición de agua tratada y el ciclo del tanque antes de introducir los peces.',
      },
      {
        id: 'alimentacion-y-salud',
        title: 'Alimentación y Salud de los Peces',
        text: 'Aprendo a alimentar adecuadamente a los peces, incluyendo la selección de alimentos balanceados y la identificación y tratamiento de enfermedades comunes en los peces de acuario.',
      },
      {
        id: 'calidad-del-agua',
        title: 'Control de Calidad del Agua',
        text: 'Aprendo a realizar pruebas de calidad del agua para medir parámetros como pH, amoníaco, nitritos y nitratos, y a ajustar estos niveles para mantener un ambiente saludable para los peces.',
      },
    ],
  },
  {
    id: 'scouts-avicultor',
    slug: 'avicultor',
    name: 'Avicultor',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'avicultor.svg',
    description:
      'Adéntrate en el mundo de la avicultura y aprende cómo cuidar y criar aves de corral de manera efectiva y responsable. Descubre las técnicas necesarias para mantener a las aves saludables y productivas, y entiende la importancia de la avicultura en la producción de alimentos.',
    keywords: ['gallinas', 'pollos', 'patos', 'huevos', 'gallinero', 'granja', 'aves'],
    requirements: [
      {
        id: 'tres-especies-de-corral',
        title: 'Conocimiento de Especies Avícolas',
        text: 'Aprendo sobre al menos tres especies de aves de corral, como pollos, patos y codornices, incluyendo sus características, necesidades y beneficios de cada una.',
      },
      {
        id: 'gallinero',
        title: 'Diseño y Mantenimiento de Gallineros',
        text: 'Diseño y participo en la construcción o mantenimiento de un gallinero, asegurándome de que proporcione un ambiente seguro y cómodo para las aves, incluyendo la disposición adecuada de espacio, perchas y nidos.',
      },
      {
        id: 'plan-de-alimentacion',
        title: 'Alimentación y Nutrición',
        text: 'Aprendo sobre las necesidades alimenticias de las aves de corral y preparo un plan de alimentación balanceado, asegurando que reciban los nutrientes necesarios para su salud y productividad.',
      },
      {
        id: 'salud-de-las-aves',
        title: 'Salud y Cuidado de las Aves',
        text: 'Identifico y aprendo a tratar enfermedades comunes en las aves de corral, y practico técnicas de cuidado preventivo, como la vacunación y el manejo adecuado del entorno.',
      },
      {
        id: 'produccion-de-huevos-y-carne',
        title: 'Producción de Huevos y Carne',
        text: 'Investigo y explico el proceso de producción de huevos y carne, incluyendo la recolección, almacenamiento y procesamiento adecuado, y la importancia de la higiene en cada etapa.',
      },
    ],
  },
  {
    id: 'scouts-botanico',
    slug: 'botanico',
    name: 'Botánico',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'botanico.svg',
    description:
      'Sumérgete en el fascinante mundo de las plantas y descubre cómo cultivarlas y cuidarlas de manera efectiva. Aprende sobre la diversidad vegetal, su importancia ecológica y cómo puedes contribuir a la conservación de la flora.',
    keywords: ['plantas', 'flores', 'hojas', 'herbario', 'semillas', 'árboles'],
    requirements: [
      {
        id: 'diez-especies-de-plantas',
        title: 'Conocimiento de Plantas',
        text: 'Investigo y aprendo sobre al menos diez especies de plantas, incluyendo sus características, hábitats y usos. Realizo un herbario o un álbum de fotos documentando estas plantas.',
      },
      {
        id: 'identificacion-y-clasificacion',
        title: 'Identificación y Clasificación',
        text: 'Aprendo a identificar y clasificar plantas utilizando claves de identificación y libros de referencia, reconociendo las principales familias y géneros.',
      },
      {
        id: 'cultivo-de-cinco-plantas',
        title: 'Cultivo y Cuidado de Plantas',
        text: 'Practico técnicas de cultivo, incluyendo la siembra, trasplante, riego y fertilización, cultivando al menos cinco tipos de plantas diferentes en un jardín, macetas o un huerto escolar.',
      },
      {
        id: 'conservacion-de-la-flora',
        title: 'Conservación de la Flora',
        text: 'Investigo sobre la importancia de la conservación de las plantas y participo en un proyecto de conservación, como la reforestación, la creación de un jardín botánico escolar o la promoción de plantas nativas en la comunidad.',
      },
      {
        id: 'enfermedades-y-plagas',
        title: 'Enfermedades y Plagas',
        text: 'Aprendo a identificar y manejar enfermedades y plagas comunes en las plantas, utilizando métodos ecológicos y sostenibles para su control.',
      },
      {
        id: 'proyecto-educativo-de-botanica',
        title: 'Proyecto Educativo sobre Botánica',
        text: 'Desarrollo y presento un proyecto educativo sobre la importancia de las plantas, sus beneficios ecológicos y su conservación, dirigiéndome a mi grupo, escuela o comunidad.',
      },
    ],
  },
  {
    id: 'scouts-cabuyeria',
    slug: 'cabuyeria',
    name: 'Cabuyería',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'cabuyeria.svg',
    description:
      'Descubre la importancia y la utilidad de los nudos y amarres en la vida cotidiana y en actividades al aire libre. Aprende a realizar diferentes tipos de nudos y a aplicarlos de manera segura y efectiva en diversas situaciones, desarrollando habilidades prácticas y versátiles.',
    keywords: ['nudos', 'amarres', 'cuerdas', 'sogas', 'atar', 'escalada'],
    requirements: [
      {
        id: 'cuerdas-y-herramientas',
        title: 'Conocimiento de Materiales y Herramientas',
        text: 'Aprendo sobre los diferentes tipos de cuerdas y sus usos específicos, así como sobre las herramientas básicas utilizadas en cabuyería, como la soga y el mosquetón.',
      },
      {
        id: 'diez-nudos-basicos',
        title: 'Nudos Básicos',
        text: 'Practico y demuestro la habilidad para realizar al menos diez nudos básicos, incluyendo el nudo llano, el nudo de ocho, el nudo de escota, el nudo de as de guía y el nudo de ballestrinque.',
      },
      {
        id: 'cinco-amarres-y-encordados',
        title: 'Amarres y Encordados',
        text: 'Aprendo a realizar al menos cinco tipos de amarres y encordados, como el amarre cuadrado, el amarre diagonal, el amarre de trípode y el encordado de paracaídas, aplicándolos en situaciones prácticas.',
      },
      {
        id: 'tres-situaciones-practicas',
        title: 'Aplicaciones Prácticas',
        text: 'Demuestro la aplicación de nudos y amarres en al menos tres situaciones prácticas, como la construcción de una tienda de campaña, la creación de una camilla improvisada o la instalación de una línea de vida.',
      },
      {
        id: 'mantenimiento-y-seguridad',
        title: 'Mantenimiento y Seguridad',
        text: 'Conozco y practico el mantenimiento adecuado de las cuerdas y herramientas de cabuyería, así como las normas de seguridad necesarias para evitar accidentes y asegurar la durabilidad del equipo.',
        safetyExcerpt: 'las normas de seguridad necesarias para evitar accidentes',
      },
      {
        id: 'proyecto-de-cabuyeria',
        title: 'Proyecto de Cabuyería',
        text: 'Desarrollo y ejecuto un proyecto que involucre el uso de nudos y amarres, como la construcción de una estructura temporal, una actividad de escalada o una demostración educativa para mi grupo, escuela o comunidad.',
      },
    ],
  },
  {
    id: 'scouts-campismo',
    slug: 'campismo',
    name: 'Campismo',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'campismo.svg',
    description:
      'Embárcate en la aventura del campismo y aprende a vivir en armonía con la naturaleza. Desarrolla habilidades esenciales para acampar de manera segura y confortable, disfrutando de la libertad y las maravillas que ofrece el aire libre.',
    keywords: [
      'campamento',
      'acampar',
      'carpa',
      'tienda de campaña',
      'fogata',
      'cocina',
      'refugio',
      'aire libre',
    ],
    requirements: [
      {
        id: 'planificacion-de-una-acampada',
        title: 'Planificación de una Acampada',
        text: 'Aprendo a planificar una acampada, incluyendo la selección del lugar, la preparación del equipo necesario y la elaboración de un itinerario que contemple actividades y medidas de seguridad.',
      },
      {
        id: 'montaje-de-tiendas',
        title: 'Montaje y Desmontaje de Tiendas de Campaña',
        text: 'Practico el montaje y desmontaje de diferentes tipos de tiendas de campaña, asegurándome de que estén correctamente instaladas y protegidas contra el clima.',
      },
      {
        id: 'refugios-naturales',
        title: 'Construcción de Refugios Naturales',
        text: 'Aprendo a construir refugios temporales utilizando materiales naturales disponibles en el entorno, garantizando que sean seguros y funcionales.',
        safetyExcerpt: 'garantizando que sean seguros y funcionales',
      },
      {
        id: 'tres-comidas-al-aire-libre',
        title: 'Cocina al Aire Libre',
        text: 'Preparo al menos tres comidas utilizando métodos de cocina al aire libre, como la fogata, el hornillo portátil o la parrilla, siguiendo principios de seguridad alimentaria y ecológica.',
        safetyExcerpt: 'siguiendo principios de seguridad alimentaria y ecológica',
      },
      {
        id: 'orientacion-y-navegacion',
        title: 'Orientación y Navegación',
        text: 'Demuestro habilidades de orientación y navegación en la naturaleza, utilizando mapas, brújulas y técnicas de orientación natural para planificar y seguir una ruta.',
      },
      {
        id: 'cuidado-del-entorno',
        title: 'Cuidado y Conservación del Entorno Natural',
        text: 'Practico principios de mínimo impacto ambiental, como dejar sin rastro, gestión de residuos y respeto por la flora y fauna local, contribuyendo a la conservación del entorno natural.',
      },
    ],
  },
  {
    id: 'scouts-construcciones-pioneras',
    slug: 'construcciones-pioneras',
    name: 'Construcciones Pioneras',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'construcciones-pioneras.svg',
    description:
      'Adéntrate en el arte del pionerismo y aprende a construir estructuras útiles y creativas utilizando técnicas tradicionales. Desarrolla habilidades de construcción y trabajo en equipo mientras creas proyectos que mejoran tu campamento y fortalecen tu conexión con la naturaleza.',
    keywords: [
      'pionerías',
      'construir',
      'troncos',
      'madera',
      'nudos',
      'amarres',
      'puentes',
      'torres',
    ],
    requirements: [
      {
        id: 'materiales-y-herramientas',
        title: 'Conocimiento de Materiales y Herramientas',
        text: 'Aprendo sobre los diferentes tipos de materiales y herramientas utilizados en las construcciones pioneras, incluyendo maderas, cuerdas y herramientas manuales.',
      },
      {
        id: 'cinco-nudos-y-amarres',
        title: 'Nudos y Amarres Básicos',
        text: 'Practico y demuestro la habilidad para realizar al menos cinco nudos y amarres esenciales, como el nudo llano, el nudo de as de guía, el nudo de ballestrinque, el amarre cuadrado y el amarre diagonal.',
      },
      {
        id: 'diseno-de-un-proyecto',
        title: 'Diseño y Planificación de Proyectos',
        text: 'Aprendo a diseñar y planificar un proyecto de construcción pionera, incluyendo la creación de planos y la lista de materiales necesarios.',
      },
      {
        id: 'tres-estructuras-basicas',
        title: 'Construcción de Estructuras Básicas',
        text: 'Participo en la construcción de al menos tres estructuras pioneras básicas, como un trípode, una mesa de campo y una torre de observación, utilizando técnicas adecuadas y seguras.',
        safetyExcerpt: 'utilizando técnicas adecuadas y seguras',
      },
      {
        id: 'mantenimiento-y-seguridad',
        title: 'Mantenimiento y Seguridad en Construcciones',
        text: 'Conozco y practico las normas de seguridad en la construcción de estructuras pioneras, incluyendo el mantenimiento adecuado de las herramientas y la supervisión de las construcciones para garantizar su estabilidad y seguridad.',
        safetyExcerpt:
          'practico las normas de seguridad en la construcción de estructuras pioneras',
      },
      {
        id: 'construccion-avanzada',
        title: 'Proyecto de Construcción Avanzada',
        text: 'Desarrollo y ejecuto un proyecto de construcción pionera más avanzado, como un puente colgante, una cocina de campamento o un refugio elevado, demostrando todas las habilidades adquiridas y documentando el proceso y los resultados.',
      },
    ],
  },
  {
    id: 'scouts-conservacionista',
    slug: 'conservacionista',
    name: 'Conservacionista',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'conservacionista.svg',
    description:
      'Conviértete en un defensor del medio ambiente y aprende cómo puedes ayudar a proteger y conservar la naturaleza. Descubre la importancia de la biodiversidad, la gestión sostenible de recursos y las acciones que puedes tomar para hacer una diferencia positiva en el planeta.',
    keywords: [
      'medio ambiente',
      'ecología',
      'planeta',
      'animales en peligro',
      'árboles',
      'ahorro de agua',
      'energía',
    ],
    requirements: [
      {
        id: 'tres-ecosistemas',
        title: 'Conocimiento de Ecosistemas y Biodiversidad',
        text: 'Investigo y aprendo sobre al menos tres ecosistemas diferentes y su biodiversidad, incluyendo los animales y plantas que los habitan, y la importancia de cada uno en el equilibrio ecológico.',
      },
      {
        id: 'reduccion-de-residuos',
        title: 'Reducción y Manejo de Residuos',
        text: 'Practico y demuestro técnicas de reducción, reutilización y reciclaje de residuos en mi hogar, escuela o comunidad, explicando cómo estas acciones ayudan a conservar el medio ambiente.',
      },
      {
        id: 'proyecto-de-conservacion',
        title: 'Proyecto de Conservación de la Naturaleza',
        text: 'Desarrollo y participo en un proyecto de conservación, como la reforestación de un área, la limpieza de un río o playa, o la creación de un jardín de plantas nativas.',
      },
      {
        id: 'educacion-ambiental',
        title: 'Educación Ambiental',
        text: 'Organizo y llevo a cabo una actividad educativa sobre la importancia de la conservación, como una presentación, un taller o una campaña de concienciación en mi comunidad.',
      },
      {
        id: 'dos-especies-en-peligro',
        title: 'Estudio de Especies en Peligro',
        text: 'Investigo y presento sobre al menos dos especies en peligro de extinción, describiendo las amenazas que enfrentan y las acciones que se pueden tomar para su protección.',
      },
      {
        id: 'ahorro-de-agua-y-energia',
        title: 'Conservación del Agua y la Energía',
        text: 'Aprendo y aplico técnicas para conservar agua y energía en mi vida diaria, como el uso de dispositivos de bajo consumo, la implementación de prácticas de ahorro de agua y la promoción de energías renovables.',
      },
    ],
  },
  {
    id: 'scouts-entomologo',
    slug: 'entomologo',
    name: 'Entomólogo',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'entomologo.svg',
    description:
      'Adéntrate en el fascinante mundo de los insectos y descubre su increíble diversidad y su papel crucial en el ecosistema. Aprende a observar, identificar y estudiar diferentes especies de insectos, y entiende su importancia en la naturaleza y para la humanidad.',
    keywords: ['insectos', 'bichos', 'mariposas', 'hormigas', 'abejas', 'escarabajos'],
    requirements: [
      {
        id: 'clasificacion-de-los-insectos',
        title: 'Conocimiento de los Insectos',
        text: 'Aprendo sobre la clasificación y las características básicas de los insectos, incluyendo las diferencias entre órdenes y familias, y su ciclo de vida.',
      },
      {
        id: 'diez-insectos-observados',
        title: 'Colección y Observación de Insectos',
        text: 'Recolecto y observo al menos diez especies diferentes de insectos, documentando sus características y comportamientos, y creando un diario de campo con mis observaciones.',
      },
      {
        id: 'identificacion-de-cinco-especies',
        title: 'Identificación de Especies',
        text: 'Utilizo guías de campo y claves de identificación para identificar correctamente al menos cinco especies de insectos, describiendo sus características distintivas y su hábitat.',
      },
      {
        id: 'insectos-de-un-ecosistema-local',
        title: 'Estudio de un Ecosistema Local',
        text: 'Realizo un estudio de los insectos en un ecosistema local, observando su diversidad y el papel que juegan en el equilibrio ecológico, y presento mis hallazgos a mi grupo o comunidad.',
      },
      {
        id: 'impacto-en-agricultura-y-salud',
        title: 'Impacto de los Insectos en la Agricultura y la Salud',
        text: 'Investigo y presento sobre el impacto de los insectos en la agricultura, la salud humana y el medio ambiente, incluyendo tanto los beneficios (como la polinización) como las amenazas (como plagas y vectores de enfermedades).',
      },
      {
        id: 'proyecto-de-conservacion-de-insectos',
        title: 'Proyecto de Conservación de Insectos',
        text: 'Desarrollo y participo en un proyecto de conservación que beneficie a los insectos, como la creación de un jardín de polinizadores, la instalación de hoteles de insectos o la promoción de prácticas agrícolas sostenibles.',
      },
    ],
  },
  {
    id: 'scouts-excursionista',
    slug: 'excursionista',
    name: 'Excursionista',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'excursionista.svg',
    description:
      'Explora la belleza y la aventura del senderismo y descubre cómo planificar y disfrutar de excursiones seguras y emocionantes. Aprende habilidades esenciales para navegar por senderos, respetar el entorno natural y desarrollar tu resistencia física y mental.',
    keywords: ['caminatas', 'senderismo', 'senderos', 'montaña', 'mochila', 'paseos', 'aire libre'],
    requirements: [
      {
        id: 'planificacion-de-una-excursion',
        title: 'Planificación de Excursiones',
        text: 'Aprendo a planificar una excursión, incluyendo la selección de la ruta, la preparación del equipo necesario, la consideración del clima y la elaboración de un itinerario detallado.',
      },
      {
        id: 'orientacion-y-navegacion',
        title: 'Orientación y Navegación',
        text: 'Demuestro habilidades de orientación y navegación utilizando mapas, brújulas y técnicas de orientación natural para seguir una ruta y no perderme en el camino.',
      },
      {
        id: 'seguridad-al-aire-libre',
        title: 'Seguridad al Aire Libre',
        text: 'Conozco y aplico las normas de seguridad al aire libre, incluyendo la identificación de riesgos, la prevención de accidentes y la actuación en caso de emergencia.',
        safetyExcerpt: 'aplico las normas de seguridad al aire libre',
      },
      {
        id: 'cuidado-del-entorno',
        title: 'Cuidado y Conservación del Entorno Natural',
        text: 'Practico principios de mínimo impacto ambiental, como dejar sin rastro, gestión de residuos y respeto por la flora y fauna local, contribuyendo a la conservación del entorno natural.',
      },
      {
        id: 'tres-excursiones',
        title: 'Participación en Excursiones',
        text: 'Participo en al menos tres excursiones, cada una de un día completo, aplicando todas las habilidades aprendidas y reflexionando sobre la experiencia.',
      },
      {
        id: 'servicio-ambiental',
        title: 'Proyecto de Servicio Ambiental',
        text: 'Desarrollo y ejecuto un proyecto de servicio ambiental relacionado con el senderismo, como la limpieza de senderos, la instalación de señalización o la promoción del senderismo responsable en mi comunidad.',
      },
    ],
  },
  {
    id: 'scouts-forestal',
    slug: 'forestal',
    name: 'Forestal',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'forestal.svg',
    description:
      'Sumérgete en el mundo de los bosques y descubre cómo puedes contribuir a su conservación y gestión sostenible. Aprende sobre la importancia de los bosques para el medio ambiente y la humanidad, y desarrolla habilidades para proteger y mantener estos valiosos ecosistemas.',
    keywords: ['bosques', 'árboles', 'plantar', 'reforestación', 'incendios', 'madera'],
    requirements: [
      {
        id: 'tipos-de-bosques',
        title: 'Conocimiento de los Bosques',
        text: 'Aprendo sobre los diferentes tipos de bosques, sus características, la biodiversidad que albergan y su importancia ecológica y económica.',
      },
      {
        id: 'diez-arboles-y-plantas',
        title: 'Identificación de Árboles y Plantas',
        text: 'Identifico y describo al menos diez especies de árboles y plantas comunes en los bosques de mi región, incluyendo sus características y su papel en el ecosistema.',
      },
      {
        id: 'plantacion-de-arboles',
        title: 'Reforestación y Plantación de Árboles',
        text: 'Participo en actividades de reforestación, aprendiendo y practicando técnicas de plantación de árboles y el cuidado de las plántulas.',
      },
      {
        id: 'prevencion-de-incendios',
        title: 'Prevención de Incendios Forestales',
        text: 'Aprendo sobre las causas y consecuencias de los incendios forestales, y practico medidas de prevención y respuesta ante incendios, incluyendo la creación de cortafuegos y el uso de herramientas básicas de extinción.',
      },
      {
        id: 'gestion-sostenible-de-recursos',
        title: 'Gestión Sostenible de Recursos Forestales',
        text: 'Investigo y presento sobre prácticas de gestión sostenible de los recursos forestales, como el manejo de madera, la conservación de la biodiversidad y la promoción de productos forestales no maderables.',
      },
      {
        id: 'proyecto-de-conservacion-forestal',
        title: 'Proyecto de Conservación Forestal',
        text: 'Desarrollo y participo en un proyecto de conservación forestal en mi comunidad, como la creación de senderos educativos, la instalación de señalización para la protección de áreas sensibles o la organización de campañas de concienciación.',
      },
    ],
  },
  {
    id: 'scouts-gestor-de-vida-silvestre',
    slug: 'gestor-de-vida-silvestre',
    name: 'Gestor de Vida Silvestre',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'gestor-de-vida-silvestre.svg',
    description:
      'Adéntrate en el mundo de la gestión de la vida silvestre y aprende cómo proteger y conservar a los animales y sus hábitats naturales. Descubre la importancia de la biodiversidad y desarrolla habilidades que te permitirán contribuir de manera significativa a la conservación de la fauna.',
    keywords: [
      'animales',
      'fauna',
      'animales salvajes',
      'hábitat',
      'proteger animales',
      'cajas nido',
    ],
    requirements: [
      {
        id: 'importancia-y-amenazas',
        title: 'Conocimiento de la Vida Silvestre',
        text: 'Aprendo sobre la importancia de la vida silvestre en los ecosistemas y las principales amenazas que enfrentan, como la pérdida de hábitat, la caza furtiva y el cambio climático.',
      },
      {
        id: 'diez-especies-locales',
        title: 'Identificación de Especies Locales',
        text: 'Identifico y estudio al menos diez especies de fauna local, incluyendo sus características, comportamiento y el papel que desempeñan en el ecosistema.',
      },
      {
        id: 'diario-de-campo',
        title: 'Observación y Registro de Vida Silvestre',
        text: 'Realizo observaciones de campo, documentando la presencia y comportamiento de la fauna local en un diario de campo, incluyendo fotografías y descripciones detalladas.',
      },
      {
        id: 'proyecto-de-conservacion',
        title: 'Proyectos de Conservación',
        text: 'Participo en al menos un proyecto de conservación de vida silvestre, como la restauración de hábitats, la creación de corredores de vida silvestre o la instalación de refugios y cajas nido.',
      },
      {
        id: 'actividad-educativa',
        title: 'Educación y Concienciación',
        text: 'Desarrollo y llevo a cabo una actividad educativa sobre la importancia de la conservación de la vida silvestre, como una presentación, un taller o una campaña de concienciación en mi comunidad.',
      },
    ],
  },
  {
    id: 'scouts-horticultor',
    slug: 'horticultor',
    name: 'Horticultor',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'horticultor.svg',
    description:
      'Descubre la satisfacción de cultivar tus propias plantas y aprende las habilidades necesarias para ser un horticultor exitoso. Desde la siembra hasta la cosecha, comprende el proceso completo de la horticultura y su importancia para la alimentación y el medio ambiente.',
    keywords: ['huerto', 'verduras', 'hortalizas', 'sembrar', 'cosechar', 'semillas', 'tierra'],
    requirements: [
      {
        id: 'plantas-y-suelos',
        title: 'Conocimiento de Plantas y Suelos',
        text: 'Aprendo sobre los diferentes tipos de plantas hortícolas y ornamentales, así como sobre las características de los suelos y su preparación para el cultivo.',
      },
      {
        id: 'preparacion-y-siembra',
        title: 'Preparación y Siembra',
        text: 'Preparo un área de cultivo, selecciono las semillas o plántulas adecuadas y realizo la siembra siguiendo prácticas hortícolas recomendadas.',
      },
      {
        id: 'cuidado-de-cultivos',
        title: 'Cuidado y Mantenimiento de Cultivos',
        text: 'Aprendo y aplico técnicas de riego, fertilización, control de malezas y protección contra plagas y enfermedades, asegurando el crecimiento saludable de las plantas.',
      },
      {
        id: 'dos-metodos-de-propagacion',
        title: 'Técnicas de Propagación',
        text: 'Practico al menos dos métodos de propagación de plantas, como el esqueje, la división o el injerto, y explico su importancia en la horticultura.',
      },
      {
        id: 'cosecha-de-tres-cultivos',
        title: 'Cosecha y Conservación de Productos',
        text: 'Cosecho y conservo al menos tres tipos de cultivos, aprendiendo métodos de almacenamiento y preservación para mantener la calidad de los productos hortícolas.',
      },
      {
        id: 'horticultura-comunitaria',
        title: 'Proyecto de Horticultura Comunitaria',
        text: 'Desarrollo y participo en un proyecto de horticultura en mi comunidad, como la creación de un huerto escolar, la implementación de un jardín comunitario o la promoción de prácticas de horticultura sostenible.',
      },
    ],
  },
  {
    id: 'scouts-jardinero',
    slug: 'jardinero',
    name: 'Jardinero',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'jardinero.svg',
    description:
      'Sumérgete en el mundo de la jardinería y descubre cómo crear y mantener espacios verdes llenos de vida. Aprende técnicas esenciales para cuidar plantas y flores, y disfruta de la satisfacción de ver crecer y florecer tu propio jardín.',
    keywords: ['jardín', 'flores', 'plantas', 'regar', 'podar', 'macetas', 'tierra'],
    requirements: [
      {
        id: 'diez-plantas-ornamentales',
        title: 'Conocimiento de Plantas de Jardín',
        text: 'Aprendo sobre al menos diez especies de plantas ornamentales comunes en los jardines, incluyendo sus características, necesidades de crecimiento y cuidados específicos.',
      },
      {
        id: 'diseno-de-un-jardin',
        title: 'Diseño y Planificación de Jardines',
        text: 'Diseño un jardín ornamental, considerando la selección de plantas, la disposición de las áreas de plantación y la estética general del espacio.',
      },
      {
        id: 'preparacion-del-suelo',
        title: 'Preparación del Suelo y Siembra',
        text: 'Preparo el suelo adecuadamente para la siembra, aprendiendo sobre enmiendas del suelo, compostaje y técnicas de siembra directa y trasplante de plántulas.',
      },
      {
        id: 'cuidado-del-jardin',
        title: 'Cuidado y Mantenimiento del Jardín',
        text: 'Practico técnicas de riego, fertilización, poda y control de plagas y enfermedades, asegurando el crecimiento saludable de las plantas en mi jardín.',
      },
      {
        id: 'dos-metodos-de-propagacion',
        title: 'Propagación de Plantas',
        text: 'Realizo al menos dos métodos de propagación de plantas, como esquejes, acodos o división, y explico la importancia de cada método en la jardinería.',
      },
      {
        id: 'jardineria-comunitaria',
        title: 'Proyecto de Jardinería Comunitaria',
        text: 'Desarrollo y participo en un proyecto de jardinería en mi comunidad, como la creación de un jardín escolar, la implementación de un jardín comunitario o la promoción de prácticas de jardinería sostenible.',
      },
    ],
  },
  {
    id: 'scouts-reciclador',
    slug: 'reciclador',
    name: 'Reciclador',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'reciclador.svg',
    description:
      'Conviértete en un defensor del medio ambiente y aprende cómo reciclar de manera efectiva para reducir tu huella ecológica. Descubre la importancia del reciclaje en la conservación de recursos y cómo puedes contribuir a un futuro más sostenible a través de prácticas responsables de gestión de residuos.',
    keywords: [
      'reciclaje',
      'basura',
      'reciclar',
      'reutilizar',
      'plástico',
      'papel',
      'botellas',
      'manualidades',
    ],
    requirements: [
      {
        id: 'materiales-reciclables',
        title: 'Conocimiento de Materiales Reciclables',
        text: 'Aprendo sobre los diferentes tipos de materiales reciclables, como papel, cartón, vidrio, plásticos, metales y residuos orgánicos, y cómo se clasifican y procesan para su reciclaje.',
      },
      {
        id: 'clasificacion-de-residuos',
        title: 'Clasificación de Residuos',
        text: 'Practico la clasificación de residuos en mi hogar, escuela o comunidad, separando correctamente los materiales reciclables de los no reciclables y aprendiendo sobre los símbolos de reciclaje.',
      },
      {
        id: 'sistema-de-reciclaje',
        title: 'Creación de un Sistema de Reciclaje',
        text: 'Diseño e implemento un sistema de reciclaje en mi hogar, escuela o comunidad, incluyendo la instalación de contenedores de reciclaje claramente etiquetados y la educación a otros sobre su uso adecuado.',
      },
      {
        id: 'dos-proyectos-de-reutilizacion',
        title: 'Reutilización y Reducción de Residuos',
        text: 'Desarrollo al menos dos proyectos de reutilización creativa de materiales reciclables, como la creación de artesanías, muebles o juguetes, y promuevo prácticas de reducción de residuos en mi entorno.',
      },
      {
        id: 'visita-a-planta-de-reciclaje',
        title: 'Visita a una Planta de Reciclaje',
        text: 'Organizo o participo en una visita a una planta de reciclaje local, aprendiendo sobre el proceso de reciclaje, desde la recolección hasta la transformación de materiales reciclables en nuevos productos.',
      },
    ],
  },
  {
    id: 'scouts-observador',
    slug: 'observador',
    name: 'Observador',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'observador.svg',
    description:
      'Desarrolla tus habilidades de observación y aprende a captar los detalles de la naturaleza que te rodea. Conviértete en un observador atento y preciso, capaz de documentar y compartir tus descubrimientos sobre la flora y fauna de tu entorno.',
    keywords: [
      'binoculares',
      'lupa',
      'animales',
      'plantas',
      'detalles',
      'diario de campo',
      'explorar',
    ],
    requirements: [
      {
        id: 'tecnicas-de-observacion',
        title: 'Habilidades de Observación',
        text: 'Aprendo y practico técnicas de observación detallada, utilizando binoculares, lupas y cámaras para captar imágenes y detalles de la naturaleza.',
      },
      {
        id: 'diario-de-campo',
        title: 'Registro de Observaciones',
        text: 'Mantengo un diario de campo donde documento mis observaciones sobre al menos diez especies de plantas y diez especies de animales, incluyendo descripciones, comportamientos y hábitats.',
      },
      {
        id: 'identificacion-de-especies',
        title: 'Identificación de Especies',
        text: 'Utilizo guías de campo y claves de identificación para identificar correctamente al menos cinco especies de plantas y cinco especies de animales, describiendo sus características distintivas.',
      },
      {
        id: 'tres-excursiones-de-observacion',
        title: 'Realización de Excursiones de Observación',
        text: 'Participo en al menos tres excursiones de observación en diferentes entornos naturales, aplicando todas las habilidades aprendidas y reflexionando sobre las experiencias.',
      },
      {
        id: 'proyecto-de-conservacion',
        title: 'Proyecto de Conservación',
        text: 'Desarrollo y participo en un proyecto de conservación relacionado con la observación de la naturaleza, como la creación de un sendero educativo, la instalación de cajas nido o la promoción de la biodiversidad local.',
      },
      {
        id: 'presentacion-de-hallazgos',
        title: 'Presentación de Hallazgos',
        text: 'Organizo y presento una exposición o una charla sobre mis observaciones y descubrimientos a mi grupo, escuela o comunidad, compartiendo lo aprendido y promoviendo la conservación de la naturaleza.',
      },
    ],
  },
  {
    id: 'scouts-ornitologo',
    slug: 'ornitologo',
    name: 'Ornitólogo',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'ornitologo.svg',
    description:
      'Adéntrate en el fascinante mundo de las aves y aprende a identificarlas y estudiarlas en su hábitat natural. Desarrolla tus habilidades de observación y contribuye a la conservación de las aves y sus ecosistemas.',
    keywords: ['aves', 'pájaros', 'nidos', 'plumas', 'cantos', 'binoculares', 'volar'],
    requirements: [
      {
        id: 'caracteristicas-de-las-aves',
        title: 'Conocimiento de Aves',
        text: 'Aprendo sobre las características generales de las aves, incluyendo su anatomía, comportamiento y el papel que desempeñan en el ecosistema.',
      },
      {
        id: 'diez-especies-de-aves',
        title: 'Identificación de Especies de Aves',
        text: 'Utilizo guías de campo y binoculares para identificar correctamente al menos diez especies de aves en mi área local, describiendo sus características, cantos y comportamientos.',
      },
      {
        id: 'diario-de-aves',
        title: 'Registro de Observaciones',
        text: 'Mantengo un diario de campo donde documento mis observaciones sobre las aves, incluyendo fechas, lugares, descripciones detalladas y comportamientos observados.',
      },
      {
        id: 'dos-cajas-nido-o-comederos',
        title: 'Construcción de Refugios para Aves',
        text: 'Aprendo a construir y coloco al menos dos cajas nido o comederos para aves, contribuyendo a su bienestar y observando su uso por las aves locales.',
      },
      {
        id: 'programa-de-conservacion',
        title: 'Participación en Programas de Conservación',
        text: 'Participo en al menos un programa de conservación de aves, como censos de aves, proyectos de monitoreo o campañas de protección de hábitats.',
      },
      {
        id: 'actividad-educativa',
        title: 'Educación y Concienciación',
        text: 'Desarrollo y llevo a cabo una actividad educativa sobre la importancia de las aves y su conservación, como una presentación, un taller o una campaña en mi comunidad.',
      },
    ],
  },
  {
    id: 'scouts-pescador',
    slug: 'pescador',
    name: 'Pescador',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'pescador.svg',
    description:
      'Descubre la tranquilidad y la emoción de la pesca mientras aprendes técnicas para capturar diferentes especies de peces. Desarrolla tus habilidades y conocimientos sobre la conservación de los recursos acuáticos y disfruta de esta actividad al aire libre de manera responsable y segura.',
    keywords: ['pesca', 'pescar', 'peces', 'caña', 'anzuelo', 'río', 'lago'],
    requirements: [
      {
        id: 'cinco-especies-de-peces',
        title: 'Conocimiento de Especies de Peces',
        text: 'Aprendo sobre al menos cinco especies de peces comunes en las aguas locales, incluyendo sus características, hábitats y comportamientos.',
      },
      {
        id: 'equipo-y-dos-tecnicas',
        title: 'Equipo y Técnicas de Pesca',
        text: 'Aprendo sobre el equipo básico de pesca, incluyendo cañas, anzuelos, carretes y cebos, y practico al menos dos técnicas de pesca, como la pesca con mosca y la pesca con señuelo.',
      },
      {
        id: 'regulaciones-de-pesca',
        title: 'Regulaciones y Conservación',
        text: 'Investigo y explico las regulaciones locales de pesca, incluyendo las tallas mínimas y las temporadas de veda, y discuto la importancia de la pesca sostenible y la conservación de los recursos acuáticos.',
      },
      {
        id: 'seguridad-en-la-pesca',
        title: 'Seguridad en la Pesca',
        text: 'Conozco y practico las normas de seguridad durante la pesca, incluyendo el uso de chalecos salvavidas, la manipulación segura del equipo y la prevención de accidentes en el agua.',
        safetyExcerpt:
          'practico las normas de seguridad durante la pesca, incluyendo el uso de chalecos salvavidas, la manipulación segura del equipo y la prevención de accidentes en el agua',
      },
      {
        id: 'limpieza-del-pescado',
        title: 'Limpieza y Cuidado del Pescado',
        text: 'Aprendo y demuestro cómo limpiar y preparar adecuadamente el pescado capturado para el consumo, asegurándome de seguir prácticas higiénicas y responsables.',
      },
      {
        id: 'conservacion-acuatica',
        title: 'Proyecto de Conservación Acuática',
        text: 'Desarrollo y participo en un proyecto de conservación relacionado con los ecosistemas acuáticos, como la limpieza de ríos o lagos, la reforestación de riberas o la promoción de prácticas de pesca sostenible en mi comunidad.',
      },
    ],
  },
  {
    id: 'scouts-orientacion',
    slug: 'orientacion',
    name: 'Orientación',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'orientacion.svg',
    description:
      'Descubre la emoción de la navegación y aprende a orientarte en la naturaleza con confianza. Desarrolla habilidades esenciales para usar mapas, brújulas y técnicas de orientación natural, y prepárate para explorar nuevos territorios de manera segura y efectiva.',
    keywords: ['mapas', 'brújula', 'rutas', 'norte', 'estrellas', 'caminos', 'no perderse'],
    requirements: [
      {
        id: 'lectura-de-mapas',
        title: 'Lectura de Mapas',
        text: 'Aprendo a leer e interpretar diferentes tipos de mapas, incluyendo topográficos, de carreteras y de senderos, identificando símbolos, escalas y coordenadas.',
      },
      {
        id: 'uso-de-la-brujula',
        title: 'Uso de la Brújula',
        text: 'Demuestro habilidad en el uso de la brújula para determinar direcciones, tomar rumbos y seguir trayectorias en el campo.',
      },
      {
        id: 'tres-tecnicas-naturales',
        title: 'Orientación con Técnicas Naturales',
        text: 'Aprendo y practico al menos tres técnicas de orientación natural, como la observación del sol, las estrellas y la vegetación, para encontrar direcciones sin el uso de mapas o brújulas.',
      },
      {
        id: 'planificacion-de-una-ruta',
        title: 'Planificación de una Ruta',
        text: 'Planifico y ejecuto una ruta de orientación, utilizando un mapa y una brújula para navegar por un área desconocida, asegurándome de tener en cuenta la seguridad y las condiciones del terreno.',
        safetyExcerpt: 'asegurándome de tener en cuenta la seguridad y las condiciones del terreno',
      },
      {
        id: 'problemas-de-navegacion',
        title: 'Resolución de Problemas de Navegación',
        text: 'Participo en actividades o simulaciones donde debo resolver problemas de navegación, como desviaciones de ruta o la identificación de puntos de referencia en el terreno.',
      },
      {
        id: 'ensenanza-de-orientacion',
        title: 'Proyecto de Enseñanza',
        text: 'Desarrollo y llevo a cabo una actividad educativa para enseñar a otros sobre las habilidades de orientación, como un taller práctico o una demostración en un evento comunitario.',
      },
    ],
  },
  {
    id: 'scouts-trasmisionista',
    slug: 'trasmisionista',
    name: 'Trasmisionista',
    branch: 'SCOUTS',
    category: 'nature',
    badge: 'trasmisionista.svg',
    description:
      'Adéntrate en el emocionante mundo de las comunicaciones y aprende a usar equipos de transmisión para mantenerte en contacto en diversas situaciones. Desarrolla habilidades en el manejo de radios y otros dispositivos, y comprende la importancia de la comunicación efectiva y segura.',
    keywords: [
      'radio',
      'transmisión',
      'comunicaciones',
      'mensajes',
      'antena',
      'walkie-talkie',
      'emergencias',
    ],
    requirements: [
      {
        id: 'equipos-de-transmision',
        title: 'Conocimiento de Equipos de Transmisión',
        text: 'Aprendo sobre los diferentes tipos de equipos de transmisión, como radios de banda ciudadana (CB), radios de alta frecuencia (HF) y radios de muy alta frecuencia (VHF), y sus aplicaciones.',
      },
      {
        id: 'operacion-de-radios',
        title: 'Operación Básica de Radios',
        text: 'Demuestro cómo operar correctamente un radio de dos vías, incluyendo encendido/apagado, ajuste de frecuencia, uso de canales y transmisión de mensajes.',
      },
      {
        id: 'alfabeto-fonetico',
        title: 'Código Fonético y Procedimientos de Comunicación',
        text: 'Aprendo y practico el uso del alfabeto fonético internacional y los procedimientos de comunicación estándar para asegurar claridad y precisión en los mensajes.',
      },
      {
        id: 'configuracion-de-equipos',
        title: 'Configuración y Mantenimiento de Equipos',
        text: 'Aprendo a configurar y mantener los equipos de transmisión, incluyendo la instalación de antenas, el ajuste de los equipos y el cuidado de los dispositivos para garantizar un funcionamiento óptimo.',
      },
      {
        id: 'simulaciones-de-emergencia',
        title: 'Simulaciones de Comunicación de Emergencia',
        text: 'Participo en simulaciones donde uso equipos de transmisión para coordinar operaciones de emergencia, practicando habilidades de comunicación en situaciones críticas.',
      },
    ],
  },
];
