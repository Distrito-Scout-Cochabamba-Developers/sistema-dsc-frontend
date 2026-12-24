import type { Specialty } from '../../specialty.models';

/** Servicio a los Demás de Exploradores, en el orden del manual. */
export const SCOUTS_SERVICE: readonly Specialty[] = [
  {
    id: 'scouts-animador-de-la-fe',
    slug: 'animador-de-la-fe',
    name: 'Animador de la Fe',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'animador-de-la-fe.svg',
    description:
      'Fortalece tu espiritualidad y aprende a compartir tu fe con los demás. Descubre cómo puedes ser un líder positivo en tu comunidad de fe, organizando actividades, compartiendo mensajes inspiradores y viviendo los valores que promueves.',
    keywords: [
      'iglesia',
      'religión',
      'rezar',
      'oración',
      'biblia',
      'espiritualidad',
      'retiros',
      'valores',
    ],
    requirements: [
      {
        id: 'textos-sagrados',
        title: 'Conocimiento de Textos Sagrados',
        text: 'Aprendo y reflexiono sobre al menos tres pasajes significativos de los textos sagrados de mi fe, explicando su significado y cómo se aplican en la vida diaria.',
      },
      {
        id: 'servicios-religiosos',
        title: 'Participación en Servicios Religiosos',
        text: 'Participo activamente en los servicios religiosos de mi comunidad durante al menos tres meses, contribuyendo de manera significativa en las actividades y ceremonias.',
      },
      {
        id: 'actividades-de-fe',
        title: 'Organización de Actividades de Fe',
        text: 'Organizo y lidero al menos dos actividades relacionadas con mi fe, como estudios bíblicos, grupos de oración, retiros espirituales o eventos de servicio comunitario.',
      },
      {
        id: 'servicio-comunitario',
        title: 'Proyecto de Servicio Comunitario',
        text: 'Desarrollo y ejecuto un proyecto de servicio comunitario que refleje los valores de mi fe, como una campaña de recolección de alimentos, una visita a un hogar de ancianos o una limpieza comunitaria.',
      },
      {
        id: 'testimonio-personal',
        title: 'Reflexión y Testimonio Personal',
        text: 'Escribo y comparto un testimonio personal sobre mi fe y cómo ha influido en mi vida, presentándolo a mi grupo o comunidad de fe.',
      },
      {
        id: 'mentoria-espiritual',
        title: 'Mentoría y Apoyo Espiritual',
        text: 'Actúo como mentor para otros jóvenes en mi comunidad de fe, ofreciendo apoyo espiritual y ayudándolos a crecer en su propio camino de fe.',
      },
    ],
  },
  {
    id: 'scouts-amigo-de-tu-pais',
    slug: 'amigo-de-tu-pais',
    name: 'Amigo de tu País',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'amigo-de-tu-pais.svg',
    description:
      'Descubre la riqueza y diversidad de tu país. Aprende sobre su historia, cultura y geografía, y encuentra maneras de contribuir positivamente a tu comunidad. Conviértete en un embajador de los valores y tradiciones que hacen único a tu país.',
    keywords: [
      'bolivia',
      'historia',
      'mapas',
      'bandera',
      'himno',
      'tradiciones',
      'danzas',
      'geografía',
    ],
    requirements: [
      {
        id: 'historia-y-cultura',
        title: 'Historia y Cultura',
        text: 'Investigo y presento sobre al menos tres eventos históricos importantes y tres figuras relevantes de la historia de mi país, explicando su impacto y legado.',
      },
      {
        id: 'geografia-y-recursos',
        title: 'Geografía y Recursos Naturales',
        text: 'Aprendo sobre la geografía de mi país, incluyendo sus principales regiones, recursos naturales y ecosistemas, y preparo un mapa destacando estos elementos.',
      },
      {
        id: 'tradiciones-y-costumbres',
        title: 'Tradiciones y Costumbres',
        text: 'Conozco y participo en al menos dos tradiciones o costumbres culturales de mi país, como festivales, danzas o celebraciones, y documento mi experiencia.',
      },
      {
        id: 'simbolos-nacionales',
        title: 'Símbolos Nacionales',
        text: 'Investigo sobre los símbolos nacionales de mi país, como la bandera, el escudo y el himno, y explico su significado y origen.',
      },
      {
        id: 'proyecto-comunitario',
        title: 'Proyecto Comunitario',
        text: 'Desarrollo y ejecuto un proyecto que beneficie a mi comunidad, como una campaña de limpieza, una actividad educativa sobre la historia local o un evento cultural.',
      },
      {
        id: 'orgullo-nacional',
        title: 'Promoción del Orgullo Nacional',
        text: 'Creo un cartel, folleto o presentación que promueva el orgullo y conocimiento sobre mi país, y lo comparto con mi grupo, escuela o comunidad.',
      },
    ],
  },
  {
    id: 'scouts-amigo-del-mundo',
    slug: 'amigo-del-mundo',
    name: 'Amigo del Mundo',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'amigo-del-mundo.svg',
    description:
      'Explora las maravillas del mundo y aprende sobre las diversas culturas que lo habitan. Descubre cómo las diferentes tradiciones, costumbres y formas de vida pueden enriquecer nuestra comprensión del mundo y fomentar la paz y la cooperación entre los pueblos.',
    keywords: [
      'países',
      'idiomas',
      'culturas',
      'viajes',
      'cartas',
      'amigos de otros países',
      'diversidad',
      'festivales',
    ],
    requirements: [
      {
        id: 'culturas-internacionales',
        title: 'Conocimiento de Culturas Internacionales',
        text: 'Investigo y presento sobre al menos tres culturas diferentes, describiendo sus tradiciones, costumbres, festivales y formas de vida.',
      },
      {
        id: 'frases-en-otro-idioma',
        title: 'Aprendizaje de Frases Básicas en Otro Idioma',
        text: 'Aprendo y utilizo frases básicas de saludo y cortesía en al menos dos idiomas diferentes al mío.',
      },
      {
        id: 'correspondencia-internacional',
        title: 'Correspondencia Internacional',
        text: 'Mantengo correspondencia (por carta o correo electrónico) con un joven de otro país, intercambiando información sobre nuestras vidas, culturas y experiencias.',
      },
      {
        id: 'actividad-multicultural',
        title: 'Participación en una Actividad Multicultural',
        text: 'Participo en una actividad o evento multicultural, como un festival internacional, una feria cultural o una exposición de arte de otro país, y documento mi experiencia.',
      },
      {
        id: 'proyecto-de-paz-y-cooperacion',
        title: 'Proyecto de Promoción de la Paz y la Cooperación',
        text: 'Desarrollo y ejecuto un proyecto que promueva la paz, la cooperación y el entendimiento entre culturas, como una presentación sobre la importancia de la diversidad, un mural colaborativo o una campaña en redes sociales.',
      },
      {
        id: 'reflexion-sobre-diversidad',
        title: 'Reflexión sobre la Diversidad Cultural',
        text: 'Escribo una reflexión personal sobre lo que he aprendido acerca de la diversidad cultural y cómo puedo aplicar este conocimiento para promover la comprensión y la cooperación en mi comunidad.',
      },
    ],
  },
  {
    id: 'scouts-bombero',
    slug: 'bombero',
    name: 'Bombero',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'bombero.svg',
    description:
      'Adéntrate en el valiente mundo de los bomberos y aprende cómo prevenir incendios y responder a emergencias de manera segura y efectiva. Desarrolla habilidades que pueden salvar vidas y proteger tu comunidad mientras entiendes la importancia del trabajo en equipo y la valentía.',
    keywords: [
      'fuego',
      'incendios',
      'extintor',
      'mangueras',
      'rescate',
      'emergencias',
      'evacuación',
      'casco',
    ],
    requirements: [
      {
        id: 'prevencion-de-incendios',
        title: 'Conocimiento de la Prevención de Incendios',
        text: 'Aprendo sobre las causas comunes de los incendios y las medidas de prevención que pueden tomarse en el hogar y la comunidad para evitar incendios.',
      },
      {
        id: 'equipos-y-herramientas',
        title: 'Equipos y Herramientas de Bomberos',
        text: 'Conozco los equipos y herramientas básicas utilizadas por los bomberos, como mangueras, extintores, equipo de protección personal, y aprendo cómo funcionan.',
      },
      {
        id: 'uso-de-extintores',
        title: 'Uso de Extintores',
        text: 'Aprendo y demuestro cómo utilizar correctamente diferentes tipos de extintores para apagar fuegos pequeños de acuerdo con su clase (A, B, C, D y K).',
      },
      {
        id: 'plan-de-evacuacion',
        title: 'Plan de Evacuación',
        text: 'Desarrollo un plan de evacuación para mi hogar o escuela, incluyendo rutas de escape, puntos de reunión y procedimientos en caso de emergencia.',
      },
      {
        id: 'primeros-auxilios-basicos',
        title: 'Técnicas Básicas de Primeros Auxilios',
        text: 'Aprendo y practico técnicas básicas de primeros auxilios, incluyendo cómo tratar quemaduras menores, cortes, y cómo realizar reanimación cardiopulmonar (RCP) básica.',
      },
      {
        id: 'visita-a-estacion',
        title: 'Visita a una Estación de Bomberos',
        text: 'Organizo o participo en una visita a una estación de bomberos local, aprendiendo de los profesionales sobre su trabajo diario, los desafíos que enfrentan y las experiencias que tienen.',
      },
    ],
  },
  {
    id: 'scouts-civismo',
    slug: 'civismo',
    name: 'Civismo',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'civismo.svg',
    description:
      'Descubre la importancia de ser un buen ciudadano y cómo puedes contribuir positivamente a tu comunidad. Aprende sobre tus derechos y deberes, y encuentra maneras de involucrarte activamente para hacer de tu entorno un lugar mejor para todos.',
    keywords: [
      'ciudadanos',
      'derechos',
      'leyes',
      'constitución',
      'gobierno',
      'votar',
      'voluntariado',
      'comunidad',
    ],
    requirements: [
      {
        id: 'derechos-y-deberes',
        title: 'Conocimiento de Derechos y Deberes Ciudadanos',
        text: 'Investigo y aprendo sobre los derechos y deberes fundamentales de los ciudadanos en mi país, incluyendo la Constitución y leyes relevantes.',
      },
      {
        id: 'participacion-en-la-comunidad',
        title: 'Participación en la Comunidad',
        text: 'Participo en al menos dos actividades comunitarias o proyectos de servicio, como campañas de limpieza, programas de ayuda social o eventos comunitarios, y reflexiono sobre mi experiencia.',
      },
      {
        id: 'sistemas-de-gobierno',
        title: 'Sistemas de Gobierno',
        text: 'Aprendo sobre los diferentes niveles y funciones del gobierno en mi país, incluyendo las responsabilidades de los funcionarios públicos y cómo se toman las decisiones que afectan a la comunidad.',
      },
      {
        id: 'educacion-civica',
        title: 'Educación Cívica',
        text: 'Organizo o participo en una sesión educativa sobre un tema de interés cívico, como la importancia del voto, el voluntariado o la protección del medio ambiente, y comparto lo aprendido con mi grupo.',
      },
      {
        id: 'proyecto-de-impacto-comunitario',
        title: 'Proyecto de Impacto Comunitario',
        text: 'Desarrollo y ejecuto un proyecto que beneficie a mi comunidad, como una campaña de concienciación, una recolección de fondos para una causa local o una mejora en la infraestructura comunitaria.',
      },
      {
        id: 'reflexion-personal',
        title: 'Reflexión Personal',
        text: 'Escribo una reflexión personal sobre lo que significa ser un buen ciudadano y cómo puedo aplicar los principios de civismo en mi vida diaria para contribuir positivamente a mi comunidad.',
      },
    ],
  },
  {
    id: 'scouts-cocinero',
    slug: 'cocinero',
    name: 'Cocinero',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'cocinero.svg',
    description:
      'Adéntrate en el mundo de la cocina y descubre cómo preparar deliciosos y nutritivos platillos. Aprende técnicas culinarias, experimenta con recetas y desarrolla habilidades que te permitirán sorprender a tus amigos y familiares con tus creaciones culinarias.',
    keywords: [
      'cocinar',
      'comida',
      'recetas',
      'postres',
      'hornear',
      'ensaladas',
      'sopas',
      'cocina',
    ],
    requirements: [
      {
        id: 'seguridad-alimentaria',
        title: 'Conocimiento de Seguridad Alimentaria',
        text: 'Aprendo sobre las normas básicas de higiene y seguridad en la cocina, incluyendo el manejo seguro de alimentos y utensilios, y la importancia de mantener una cocina limpia.',
      },
      {
        id: 'tecnicas-basicas-de-cocina',
        title: 'Técnicas Básicas de Cocina',
        text: 'Practico al menos cinco técnicas básicas de cocina, como cortar, picar, sofreír, hervir y hornear, y demuestro mi habilidad en cada una.',
      },
      {
        id: 'tres-recetas-simples',
        title: 'Preparación de Recetas Simples',
        text: 'Preparo al menos tres recetas simples y nutritivas, como ensaladas, sopas y platillos principales, siguiendo las instrucciones de manera precisa.',
      },
      {
        id: 'cocina-internacional',
        title: 'Cocina Internacional',
        text: 'Investigo y preparo un platillo típico de otro país, aprendiendo sobre los ingredientes y técnicas específicas de esa cultura culinaria.',
      },
      {
        id: 'menu-completo',
        title: 'Planificación de Menús',
        text: 'Diseño y preparo un menú completo para una comida, incluyendo entrada, plato principal y postre, teniendo en cuenta el equilibrio nutricional y la presentación.',
      },
      {
        id: 'cocina-comunitaria',
        title: 'Proyecto de Cocina Comunitaria',
        text: 'Participo en un proyecto de cocina comunitaria, como una actividad de preparación de alimentos para personas necesitadas, una demostración de cocina en una feria local o un taller de cocina saludable para niños.',
      },
    ],
  },
  {
    id: 'scouts-educador-vial',
    slug: 'educador-vial',
    name: 'Educador Vial',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'educador-vial.svg',
    description:
      'Conviértete en un defensor de la seguridad vial y ayuda a crear un entorno más seguro para todos. Aprende sobre las normas de tránsito, la importancia del comportamiento responsable en la vía pública y cómo puedes enseñar a otros a ser usuarios de la vía más seguros.',
    keywords: [
      'tránsito',
      'semáforo',
      'señales',
      'calle',
      'autos',
      'bicicleta',
      'peatones',
      'conductores',
    ],
    requirements: [
      {
        id: 'normas-de-transito',
        title: 'Conocimiento de Normas de Tránsito',
        text: 'Investigo y aprendo sobre las normas de tránsito básicas de mi país, incluyendo señales de tráfico, reglas para peatones, ciclistas y conductores, y el significado de las señales de tráfico más comunes.',
      },
      {
        id: 'veinte-senales-de-trafico',
        title: 'Identificación de Señales de Tránsito',
        text: 'Identifico y explico al menos 20 señales de tráfico diferentes, describiendo su significado y la importancia de cada una para la seguridad vial.',
      },
      {
        id: 'simulacion-de-transito',
        title: 'Simulación de Situaciones de Tránsito',
        text: 'Participo en simulaciones o ejercicios prácticos que representen situaciones de tránsito comunes, demostrando mi comprensión de cómo aplicar las normas de tránsito en la vida real.',
      },
      {
        id: 'proyecto-de-educacion-vial',
        title: 'Proyecto de Educación Vial',
        text: 'Desarrollo y ejecuto un proyecto educativo sobre seguridad vial, como una campaña de concienciación, una charla en una escuela o un taller para niños, promoviendo el respeto y la responsabilidad en la vía pública.',
      },
      {
        id: 'accidentes-de-transito',
        title: 'Investigación sobre Accidentes de Tránsito',
        text: 'Investigo y presento sobre las causas y consecuencias de los accidentes de tránsito, incluyendo estadísticas locales y estrategias de prevención.',
      },
    ],
  },
  {
    id: 'scouts-feng-shui',
    slug: 'feng-shui',
    name: 'Feng Shui',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'feng-shui.svg',
    description:
      'Explora el mundo del Feng Shui y aprende cómo el diseño y la organización de los espacios pueden influir en tu bienestar y energía. Descubre los principios fundamentales del Feng Shui y desarrolla habilidades para aplicar estos conocimientos en tu entorno diario, creando espacios armoniosos y equilibrados.',
    keywords: [
      'decoración',
      'ordenar',
      'habitación',
      'energía',
      'armonía',
      'jardín',
      'plantas',
      'equilibrio',
    ],
    requirements: [
      {
        id: 'fundamentos-del-feng-shui',
        title: 'Conocimiento de los Fundamentos del Feng Shui',
        text: 'Aprendo sobre la historia y los principios básicos del Feng Shui, incluyendo el concepto de energía (Qi), los cinco elementos (agua, madera, fuego, tierra y metal) y el bagua.',
      },
      {
        id: 'mapa-bagua',
        title: 'Mapa Bagua',
        text: 'Aprendo a elaborar un mapa bagua y lo aplico en un espacio de mi elección (como mi habitación, sala de estar o área de estudio), identificando las áreas correspondientes a los diferentes aspectos de la vida (salud, amor, carrera, etc.).',
      },
      {
        id: 'equilibrio-de-cinco-elementos',
        title: 'Equilibrio de los Cinco Elementos',
        text: 'Aprendo a equilibrar los cinco elementos en un espacio, utilizando colores, materiales y formas que representen cada elemento, y aplico estos principios en la decoración de una habitación.',
      },
      {
        id: 'organizacion-de-espacios',
        title: 'Organización y Despeje de Espacios',
        text: 'Practico técnicas de organización y despeje de espacios para mejorar el flujo de energía, eliminando el desorden y reorganizando los objetos para crear un entorno más armonioso.',
      },
      {
        id: 'jardin-feng-shui',
        title: 'Creación de un Jardín Feng Shui',
        text: 'Diseño y creo un pequeño jardín Feng Shui, utilizando plantas, agua y otros elementos naturales para promover el equilibrio y la armonía en un espacio exterior o interior.',
      },
    ],
  },
  {
    id: 'scouts-gerente-de-hogar',
    slug: 'gerente-de-hogar',
    name: 'Gerente de Hogar',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'gerente-de-hogar.svg',
    description:
      'Conviértete en un experto en la administración del hogar y aprende a manejar las tareas diarias con eficiencia y responsabilidad. Descubre cómo mantener un hogar limpio y organizado, gestionar el tiempo y los recursos, y desarrollar habilidades que te serán útiles toda la vida.',
    keywords: [
      'casa',
      'limpiar',
      'ordenar',
      'lavar ropa',
      'planchar',
      'cocinar',
      'ahorrar',
      'presupuesto',
    ],
    requirements: [
      {
        id: 'planificacion-de-tareas',
        title: 'Planificación y Organización',
        text: 'Aprendo a planificar y organizar las tareas del hogar, incluyendo la creación de un horario semanal para las tareas domésticas y el manejo de un presupuesto básico para gastos del hogar.',
      },
      {
        id: 'limpieza-del-hogar',
        title: 'Limpieza y Mantenimiento del Hogar',
        text: 'Realizo tareas de limpieza y mantenimiento del hogar, como barrer, trapear, limpiar ventanas, lavar platos y ropa, y organizar espacios de almacenamiento.',
      },
      {
        id: 'tres-comidas-saludables',
        title: 'Cocina y Nutrición',
        text: 'Planifico, preparo y cocino al menos tres comidas saludables y equilibradas, siguiendo principios básicos de nutrición y seguridad alimentaria.',
      },
      {
        id: 'primeros-auxilios-domesticos',
        title: 'Primeros Auxilios Domésticos',
        text: 'Aprendo y practico técnicas básicas de primeros auxilios, como tratar quemaduras menores, cortes y heridas, y qué hacer en caso de atragantamiento o desmayos.',
      },
      {
        id: 'cuidado-de-ropa-y-calzado',
        title: 'Cuidado de la Ropa y del Calzado',
        text: 'Aprendo a cuidar adecuadamente la ropa y el calzado, incluyendo técnicas de lavado, secado, planchado y reparación básica.',
      },
      {
        id: 'proyecto-de-mejora',
        title: 'Proyecto de Mejora del Hogar',
        text: 'Desarrollo y ejecuto un proyecto que mejore algún aspecto del hogar, como organizar un espacio, decorar una habitación o reparar un mueble, y documento el proceso y el resultado.',
      },
    ],
  },
  {
    id: 'scouts-guia',
    slug: 'guia',
    name: 'Guía',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'guia.svg',
    description:
      'Descubre el emocionante mundo del liderazgo y la aventura al aire libre. Aprende a planificar y guiar excursiones, a orientar en la naturaleza y a desarrollar habilidades que te permitirán liderar a tu grupo con confianza y responsabilidad.',
    keywords: [
      'excursiones',
      'liderar',
      'mapas',
      'brújula',
      'gps',
      'caminatas',
      'montaña',
      'aire libre',
    ],
    requirements: [
      {
        id: 'planificacion-de-excursiones',
        title: 'Planificación de Excursiones',
        text: 'Aprendo a planificar una excursión al aire libre, incluyendo la selección del lugar, la preparación del itinerario, la lista de equipo necesario y las medidas de seguridad.',
      },
      {
        id: 'orientacion-y-navegacion',
        title: 'Orientación y Navegación',
        text: 'Adquiero habilidades de orientación y navegación, aprendiendo a utilizar mapas, brújulas y GPS, y demuestro estas habilidades en una práctica al aire libre.',
      },
      {
        id: 'liderazgo-de-grupo',
        title: 'Liderazgo de Grupo',
        text: 'Practico técnicas de liderazgo y manejo de grupo, organizando y liderando una actividad al aire libre para mi grupo, asegurándome de mantener la cohesión y la seguridad del grupo.',
      },
      {
        id: 'auxilios-en-la-naturaleza',
        title: 'Primeros Auxilios en la Naturaleza',
        text: 'Aprendo y practico técnicas básicas de primeros auxilios específicas para actividades al aire libre, incluyendo el tratamiento de picaduras, cortes, heridas y manejo de fracturas.',
      },
      {
        id: 'entorno-natural',
        title: 'Conocimiento del Entorno Natural',
        text: 'Investigo y presento sobre la flora y fauna local del área donde realizo mis actividades al aire libre, aprendiendo a identificar plantas y animales y a respetar su hábitat.',
      },
      {
        id: 'evaluacion-de-riesgos',
        title: 'Evaluación de Riesgos y Seguridad',
        text: 'Conozco y aplico las normas de seguridad y evaluación de riesgos en actividades al aire libre, desarrollando un plan de contingencia para situaciones de emergencia durante una excursión.',
      },
    ],
  },
  {
    id: 'scouts-lechero',
    slug: 'lechero',
    name: 'Lechero',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'lechero.svg',
    description:
      'Adéntrate en el mundo de la producción láctea y aprende cómo se obtiene y maneja la leche de manera segura y efectiva. Descubre el proceso desde el ordeño hasta la elaboración de productos lácteos, desarrollando habilidades prácticas y conocimientos sobre esta importante actividad agrícola.',
    keywords: ['leche', 'vacas', 'ordeñar', 'queso', 'yogur', 'mantequilla', 'granja', 'animales'],
    requirements: [
      {
        id: 'proceso-de-produccion',
        title: 'Conocimiento del Proceso de Producción',
        text: 'Aprendo sobre el proceso completo de producción de leche, desde el ordeño hasta la pasteurización, y las diferentes etapas involucradas en la obtención de productos lácteos.',
      },
      {
        id: 'ordeno-y-manejo-animal',
        title: 'Ordeño y Manejo de Animales',
        text: 'Participo en el proceso de ordeño, aprendiendo y practicando las técnicas adecuadas para ordeñar a mano o con equipo mecánico, y el cuidado general de los animales lecheros.',
      },
      {
        id: 'higiene-en-la-produccion',
        title: 'Higiene y Seguridad Alimentaria',
        text: 'Conozco y aplico las normas de higiene y seguridad en la producción de leche, incluyendo la limpieza del equipo de ordeño y las instalaciones, y la prevención de enfermedades.',
      },
      {
        id: 'dos-productos-lacteos',
        title: 'Elaboración de Productos Lácteos',
        text: 'Preparo al menos dos productos lácteos, como queso, yogur o mantequilla, siguiendo las técnicas tradicionales y modernas de elaboración.',
      },
      {
        id: 'beneficios-de-la-leche',
        title: 'Nutrición y Beneficios de la Leche',
        text: 'Investigo y presento sobre los beneficios nutricionales de la leche y los productos lácteos, y su importancia en una dieta equilibrada.',
      },
      {
        id: 'visita-a-granja-o-planta',
        title: 'Visita a una Granja Lechera o Planta de Procesamiento',
        text: 'Organizo o participo en una visita a una granja lechera o una planta de procesamiento de productos lácteos, aprendiendo de los profesionales sobre su trabajo y los desafíos que enfrentan.',
      },
    ],
  },
  {
    id: 'scouts-primeros-auxilios',
    slug: 'primeros-auxilios',
    name: 'Primeros Auxilios',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'primeros-auxilios.svg',
    description:
      'Prepárate para actuar con rapidez y eficacia en situaciones de emergencia. Aprende habilidades esenciales de primeros auxilios que pueden salvar vidas, y desarrolla la confianza y el conocimiento necesarios para ayudar a los demás en momentos críticos.',
    keywords: [
      'emergencias',
      'heridas',
      'vendas',
      'botiquín',
      'rcp',
      'fracturas',
      'quemaduras',
      'salvar vidas',
    ],
    requirements: [
      {
        id: 'principios-de-actuacion',
        title: 'Introducción a los Primeros Auxilios',
        text: 'Aprendo sobre la importancia de los primeros auxilios y los principios básicos de cómo actuar en una emergencia, incluyendo la evaluación de la escena y la prioridad de las acciones.',
      },
      {
        id: 'reanimacion-cardiopulmonar',
        title: 'Reanimación Cardiopulmonar (RCP)',
        text: 'Aprendo y practico la técnica de RCP en adultos, niños y bebés, incluyendo el uso de un desfibrilador externo automático (DEA) si está disponible.',
        safetyExcerpt:
          'incluyendo el uso de un desfibrilador externo automático (DEA) si está disponible',
      },
      {
        id: 'heridas-y-hemorragias',
        title: 'Tratamiento de Heridas y Hemorragias',
        text: 'Aprendo a limpiar y vendar heridas, detener hemorragias y aplicar técnicas de primeros auxilios para cortes, raspaduras y heridas punzantes.',
      },
      {
        id: 'fracturas-y-lesiones-musculares',
        title: 'Manejo de Fracturas y Lesiones Musculares',
        text: 'Aprendo a inmovilizar fracturas y a tratar esguinces, torceduras y calambres, utilizando materiales disponibles para crear férulas y vendajes.',
      },
      {
        id: 'quemaduras-y-lesiones-por-calor',
        title: 'Tratamiento de Quemaduras y Lesiones por Calor',
        text: 'Aprendo a reconocer y tratar diferentes grados de quemaduras y otras lesiones causadas por el calor, como golpes de calor y agotamiento por calor.',
      },
      {
        id: 'asfixia-y-shock',
        title: 'Atención a Víctimas de Asfixia y Shock',
        text: 'Aprendo a realizar maniobras para desobstruir las vías respiratorias en personas asfixiadas y a identificar y tratar a víctimas en estado de shock.',
      },
      {
        id: 'simulacro-de-emergencia',
        title: 'Simulacro de Emergencia',
        text: 'Participo en un simulacro de emergencia donde pongo en práctica todas las habilidades aprendidas, manejando una situación simulada de primeros auxilios de manera efectiva.',
      },
    ],
  },
  {
    id: 'scouts-promotor-de-la-paz',
    slug: 'promotor-de-la-paz',
    name: 'Promotor de la Paz',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'promotor-de-la-paz.svg',
    description:
      'Conviértete en un defensor de la paz y la armonía en tu comunidad. Aprende habilidades esenciales para resolver conflictos, fomentar la cooperación y promover un entorno de respeto y comprensión. Descubre cómo puedes hacer una diferencia positiva y duradera en el mundo.',
    keywords: [
      'amistad',
      'peleas',
      'diálogo',
      'resolver problemas',
      'respeto',
      'empatía',
      'trabajo en equipo',
      'ayudar',
    ],
    requirements: [
      {
        id: 'conceptos-de-paz-y-conflicto',
        title: 'Entendimiento de la Paz y Conflicto',
        text: 'Aprendo sobre los conceptos de paz y conflicto, incluyendo las causas comunes de los conflictos y las estrategias para resolverlos de manera pacífica.',
      },
      {
        id: 'mediacion-de-conflictos',
        title: 'Habilidades de Mediación y Resolución de Conflictos',
        text: 'Practico técnicas de mediación y resolución de conflictos, como la escucha activa, la empatía y la negociación, y demuestro mi capacidad para aplicarlas en situaciones simuladas.',
      },
      {
        id: 'actividad-de-cooperacion',
        title: 'Promoción de la Cooperación',
        text: 'Organizo y lidero una actividad que fomente la cooperación y el trabajo en equipo en mi grupo o comunidad, promoviendo valores de respeto y comprensión.',
      },
      {
        id: 'servicio-comunitario',
        title: 'Proyecto de Servicio Comunitario',
        text: 'Desarrollo y ejecuto un proyecto de servicio comunitario que tenga como objetivo la promoción de la paz, como una campaña de concienciación, un evento de diálogo intercultural o una actividad de voluntariado.',
      },
      {
        id: 'lideres-por-la-paz',
        title: 'Estudio de Líderes por la Paz',
        text: 'Investigo y presento sobre al menos dos líderes o figuras históricas que hayan trabajado por la paz, describiendo sus contribuciones y el impacto de su trabajo.',
      },
      {
        id: 'reflexion-personal',
        title: 'Reflexión Personal',
        text: 'Escribo una reflexión personal sobre la importancia de la paz y cómo puedo aplicar las habilidades y conocimientos adquiridos para promover la paz en mi vida diaria y en mi comunidad.',
      },
    ],
  },
  {
    id: 'scouts-salud-mental-y-bienestar',
    slug: 'salud-mental-y-bienestar',
    name: 'Salud Mental y Bienestar',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'salud-mental-y-bienestar.svg',
    description:
      'Aprende a cuidar tu salud mental y a promover el bienestar emocional en tu comunidad. Desarrolla habilidades en autoconocimiento, manejo del estrés y apoyo emocional.',
    keywords: [
      'emociones',
      'sentimientos',
      'estrés',
      'ansiedad',
      'meditación',
      'respiración',
      'relajarse',
      'autoestima',
    ],
    requirements: [
      {
        id: 'importancia-de-salud-mental',
        title: 'Importancia de la Salud Mental',
        text: 'Aprendo sobre la importancia de la salud mental y el bienestar emocional.',
      },
      {
        id: 'manejo-del-estres',
        title: 'Técnicas de Manejo del Estrés',
        text: 'Practico técnicas de manejo del estrés y la ansiedad (meditación, respiración, ejercicio, etc.).',
      },
      {
        id: 'plan-de-un-mes',
        title: 'Plan Personal de Bienestar',
        text: 'Creo un plan personal de bienestar y lo sigo durante un mes.',
      },
      {
        id: 'taller-o-curso',
        title: 'Participación en Talleres',
        text: 'Participo en un taller o curso sobre salud mental.',
      },
      {
        id: 'recursos-de-apoyo',
        title: 'Recursos de Apoyo Emocional',
        text: 'Aprendo sobre los recursos disponibles para apoyo emocional y salud mental.',
      },
      {
        id: 'campana-de-concienciacion',
        title: 'Campaña de Concienciación',
        text: 'Desarrollar una campaña de concienciación sobre salud mental en tu escuela o comunidad.',
      },
    ],
  },
  {
    id: 'scouts-salvavidas',
    slug: 'salvavidas',
    name: 'Salvavidas',
    branch: 'SCOUTS',
    category: 'service',
    badge: 'salvavidas.svg',
    description:
      'Descubre cómo convertirte en un salvavidas y aprender habilidades que pueden salvar vidas en el agua. Desarrolla tu habilidad para nadar, aprende técnicas de rescate y adquiere el conocimiento necesario para mantener la seguridad en piscinas, lagos y playas.',
    keywords: ['nadar', 'natación', 'piscina', 'agua', 'rescate', 'playa', 'flotador', 'lago'],
    requirements: [
      {
        id: 'nadar-cien-metros',
        title: 'Natación y Resistencia',
        text: 'Demuestro mi habilidad para nadar al menos 100 metros sin parar, utilizando diferentes estilos de natación como crol, braza y espalda.',
      },
      {
        id: 'tecnicas-de-rescate',
        title: 'Técnicas de Rescate Acuático',
        text: 'Aprendo y practico técnicas básicas de rescate acuático, incluyendo el nado de rescate, el remolque de una víctima y el uso de dispositivos de flotación.',
      },
      {
        id: 'auxilios-acuaticos-y-rcp',
        title: 'Primeros Auxilios y RCP',
        text: 'Aprendo y demuestro conocimientos en primeros auxilios y reanimación cardiopulmonar (RCP) específicos para víctimas de accidentes acuáticos.',
      },
      {
        id: 'prevencion-de-accidentes',
        title: 'Evaluación de Riesgos y Prevención de Accidentes',
        text: 'Conozco y aplico las normas de seguridad en entornos acuáticos, identificando peligros potenciales y desarrollando estrategias para prevenir accidentes.',
      },
      {
        id: 'simulacion-de-emergencias',
        title: 'Simulación de Emergencias',
        text: 'Participo en simulaciones de emergencias acuáticas, donde aplico todas las habilidades aprendidas en situaciones simuladas de rescate y primeros auxilios.',
      },
      {
        id: 'promocion-de-seguridad-acuatica',
        title: 'Servicio Comunitario',
        text: 'Organizo o participo en una actividad de promoción de la seguridad acuática en mi comunidad, como una charla educativa, una campaña de concienciación o una demostración de rescate.',
      },
    ],
  },
];
