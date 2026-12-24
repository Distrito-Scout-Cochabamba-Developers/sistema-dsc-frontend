import type { Specialty } from '../../specialty.models';

/** Servicio a los Demás de Lobatos, en el orden del manual. */
export const CUBS_SERVICE: readonly Specialty[] = [
  {
    id: 'cubs-amigo-de-mi-pais',
    slug: 'amigo-de-mi-pais',
    name: 'Amigo de mi País',
    branch: 'CUBS',
    category: 'service',
    badge: 'amigo-de-mi-pais.svg',
    description:
      'Conocer tu país, saber muchas cosas de él es conocerte a ti mismo, a tu sociedad, es algo que deberíamos hacer todos para empezar a mejorar nuestro futuro y el de todos nuestros hermanos.',
    keywords: [
      'bandera',
      'escudo',
      'himno',
      'mapas',
      'departamentos',
      'presidente',
      'historia',
      'ríos y montañas',
    ],
    requirements: [
      { id: 'simbolos-patrios', text: 'Conozco los símbolos patrios de mi país.' },
      {
        id: 'nueve-departamentos',
        text: 'Conozco las principales características de los 9 departamentos.',
      },
      {
        id: 'geografia-e-hidrografia',
        text: 'Sé algo de la geografía, orografía e hidrografía de mi país.',
      },
      {
        id: 'ciudad-y-tres-provincias',
        text: 'Conozco alguna ciudad de otro departamento y 3 provincias del departamento en que vivo.',
      },
      {
        id: 'autoridades-del-pais',
        text: 'Puedo identificar a las principales autoridades de mi país, como ser: presidente, vicepresidente, prefectos, alcaldes y sé algo de ellos.',
      },
      {
        id: 'sucesos-de-la-historia',
        text: 'Conozco los sucesos más sobresalientes de la historia de mi país.',
      },
      { id: 'division-politica', text: 'Sé cuál es la división política de mi país.' },
    ],
  },
  {
    id: 'cubs-amigo-del-mundo',
    slug: 'amigo-del-mundo',
    name: 'Amigo del Mundo',
    branch: 'CUBS',
    category: 'service',
    badge: 'amigo-del-mundo.svg',
    description:
      'No solo las personas que viven junto a ti, tu familia, tu ciudad y tu país son importantes; también las personas que están lejos de ti y que no conoces tendrían que ser importantes para ti, ya que todos en el mundo somos hermanos y tenemos que velar por el bienestar de los demás.',
    keywords: [
      'países',
      'continentes',
      'banderas',
      'monedas',
      'idiomas',
      'viajar',
      'maravillas del mundo',
      'amigos de otros países',
    ],
    requirements: [
      {
        id: 'continentes-del-planeta',
        text: 'Puedo identificar los continentes del planeta y sé algo de cada uno.',
      },
      {
        id: 'organizaciones-mundiales',
        text: 'Conozco las características de las organizaciones, instituciones o movimientos a nivel mundial como ser la ONU, UNICEF, UNESCO, etc.',
      },
      {
        id: 'cinco-paises',
        text: 'Conozco las características de 5 países como ser: capital, idioma, moneda, bandera, sistema de gobierno, religión, etc.',
      },
      {
        id: 'cinco-empresas-mas-grandes',
        text: 'Conozco las características de las cinco empresas más grandes del mundo.',
      },
      {
        id: 'siete-maravillas',
        text: 'Sé cuáles son las siete maravillas del mundo y por qué se las considera «maravillas».',
      },
      {
        id: 'amigo-de-otro-continente',
        text: 'Tengo un amigo de otro continente, y conozco algo de su país.',
      },
    ],
  },
  {
    id: 'cubs-animador-de-la-fe',
    slug: 'animador-de-la-fe',
    name: 'Animador de la Fe',
    branch: 'CUBS',
    category: 'service',
    badge: 'animador-de-la-fe.svg',
    description:
      'Ser un animador de la fe significa compartir la alegría y los valores de tu fe con otros. Al aprender más sobre tu religión y sus enseñanzas, puedes fortalecer tu propia fe y ayudar a tus amigos a hacer lo mismo.',
    keywords: [
      'religión',
      'rezar',
      'oraciones',
      'iglesia',
      'misa',
      'cantos',
      'san francisco de asís',
      'ayudar a los necesitados',
    ],
    requirements: [
      {
        id: 'principios-de-mi-fe',
        text: 'Aprendo y explico los principios fundamentales de mi fe y cómo aplicarlos en mi vida diaria.',
      },
      {
        id: 'dos-actividades-religiosas-o-comunitarias',
        text: 'Participo en al menos dos actividades religiosas o comunitarias, como misas, servicios, reuniones de oración o eventos de caridad.',
      },
      {
        id: 'vida-de-francisco-de-asis',
        text: 'Conozco la vida de Francisco de Asís y presento a mi manada un resumen de su vida y enseñanzas.',
      },
      {
        id: 'dos-oraciones-o-canticos',
        text: 'Aprendo y demuestro al menos dos oraciones o cánticos de mi fe, compartiéndolos con mi manada o familia.',
      },
      {
        id: 'servicio-comunitario',
        text: 'Organizo y participo en una actividad de servicio comunitario basada en los valores de mi fe, como ayudar en un comedor comunitario o recolectar donaciones para los necesitados.',
      },
      {
        id: 'festividad-de-mi-fe',
        text: 'Investigo y presento sobre una festividad importante de mi fe, explicando su significado y cómo se celebra.',
      },
    ],
  },
  {
    id: 'cubs-aventurero-urbano',
    slug: 'aventurero-urbano',
    name: 'Aventurero Urbano',
    branch: 'CUBS',
    category: 'service',
    badge: 'aventurero-urbano.svg',
    description:
      'Explorar tu ciudad puede ser una aventura emocionante. Como Aventurero Urbano, aprenderás a orientarte, descubrirás la historia y los secretos que tu entorno urbano esconde, y participarás en juegos que te harán ver tu ciudad con nuevos ojos. ¡Sé un explorador en tu propio hogar!',
    keywords: [
      'ciudad',
      'mapas',
      'barrio',
      'búsqueda del tesoro',
      'acertijos',
      'monumentos',
      'autobús',
      'paseos',
    ],
    requirements: [
      {
        id: 'mapa-del-barrio',
        text: 'Crear un mapa detallado del barrio señalando lugares de interés histórico o cultural.',
      },
      {
        id: 'excursion-urbana',
        text: 'Guiar una excursión urbana enfocándose en la seguridad y orientación.',
      },
      {
        id: 'busqueda-del-tesoro',
        text: 'Participar en una búsqueda del tesoro que incluya resolver acertijos sobre la ciudad.',
      },
      {
        id: 'historia-de-un-monumento',
        text: 'Investigar y presentar la historia de un monumento o lugar histórico local.',
      },
      {
        id: 'uso-de-transporte-publico',
        text: 'Realizar una actividad que implique el uso de transporte público bajo supervisión, explicando las normas de seguridad.',
        safetyExcerpt: 'bajo supervisión',
      },
    ],
  },
  {
    id: 'cubs-bombero',
    slug: 'bombero',
    name: 'Bombero',
    branch: 'CUBS',
    category: 'service',
    badge: 'bombero.svg',
    description:
      'Ser un bombero es una tarea valiente y noble que implica proteger a las personas y sus propiedades del fuego y otras emergencias. Al aprender sobre el trabajo de los bomberos, puedes desarrollar habilidades de seguridad, trabajo en equipo y ayudar a tu comunidad.',
    keywords: [
      'fuego',
      'incendios',
      'extinguidor',
      'emergencias',
      'alarma de humo',
      'rescate',
      'casco',
      'simulacro',
    ],
    requirements: [
      {
        id: 'equipos-contra-incendios',
        text: 'Aprendo y demuestro cómo identificar y usar correctamente los equipos básicos de seguridad contra incendios, como extinguidores y alarmas de humo.',
      },
      {
        id: 'visita-a-estacion-de-bomberos',
        text: 'Participo en una visita a una estación de bomberos para conocer de cerca el trabajo de los bomberos y los equipos que utilizan.',
      },
      {
        id: 'simulacro-de-evacuacion',
        text: 'Aprendo y demuestro cómo realizar un simulacro de evacuación en caso de incendio, siguiendo las rutas de escape y puntos de reunión.',
      },
      {
        id: 'causas-de-incendios-en-hogar',
        text: 'Conozco y explico las principales causas de incendios en el hogar y cómo prevenirlos.',
      },
      {
        id: 'sensibilizacion-sobre-incendios',
        text: 'Participo en una actividad de sensibilización sobre la prevención de incendios, como crear y distribuir folletos informativos en mi escuela o comunidad.',
      },
      {
        id: 'demostracion-de-seguridad',
        text: 'Organizo y participo en una demostración de seguridad contra incendios para mi familia o comunidad, mostrando lo que he aprendido sobre prevención y respuesta a incendios.',
      },
    ],
  },
  {
    id: 'cubs-bioseguridad',
    slug: 'bioseguridad',
    name: 'Bioseguridad',
    branch: 'CUBS',
    category: 'service',
    badge: 'bioseguridad.svg',
    description:
      'Descubre la importancia de mantenernos seguros y saludables en nuestro entorno diario. Conviértete en un pequeño experto en bioseguridad y aprende a protegerte y a los demás de los gérmenes y enfermedades.',
    keywords: [
      'lavarse las manos',
      'gérmenes',
      'mascarilla',
      'barbijo',
      'guantes',
      'vacunas',
      'virus',
      'higiene',
    ],
    requirements: [
      {
        id: 'higiene-y-lavado-de-manos',
        text: 'Aprendo sobre la importancia de la higiene personal y cómo lavarse las manos correctamente para eliminar los gérmenes.',
      },
      {
        id: 'equipo-de-proteccion-personal',
        text: 'Participo en una actividad donde aprendo a usar correctamente el equipo de protección personal (EPP), como mascarillas y guantes.',
      },
      {
        id: 'importancia-de-las-vacunas',
        text: 'Investigo y presento sobre la importancia de las vacunas y cómo ayudan a protegernos de enfermedades.',
      },
      {
        id: 'diario-de-higiene',
        text: 'Mantengo un diario durante una semana, registrando las prácticas de higiene que sigo en mi vida diaria y cómo ayudan a mantenerme saludable.',
      },
      {
        id: 'propagacion-de-germenes',
        text: 'Aprendo sobre cómo los gérmenes se propagan y las maneras de prevenir la propagación de enfermedades, como el distanciamiento social y la desinfección de superficies.',
      },
      {
        id: 'campana-de-bioseguridad',
        text: 'Participo en una campaña o proyecto de concienciación sobre la bioseguridad en mi escuela o comunidad, compartiendo lo que he aprendido con otros.',
      },
    ],
  },
  {
    id: 'cubs-defensor-de-la-salud-mental',
    slug: 'defensor-de-la-salud-mental',
    name: 'Defensor de la Salud Mental',
    branch: 'CUBS',
    category: 'service',
    badge: 'defensor-de-la-salud-mental.svg',
    description:
      'El Defensor de la Salud Mental promueve la conciencia y el cuidado de la salud mental entre los lobatos y en su comunidad. Aprenden sobre emociones, estrategias de manejo del estrés y la importancia de hablar sobre la salud mental.',
    keywords: [
      'emociones',
      'sentimientos',
      'respirar profundo',
      'calma',
      'estrés',
      'tristeza',
      'hablar con amigos',
      'bienestar',
    ],
    requirements: [
      {
        id: 'emociones-basicas',
        text: 'Aprendo sobre emociones básicas y su impacto en nuestro bienestar.',
      },
      {
        id: 'manejo-del-estres',
        text: 'Practico y enseño técnicas simples de manejo del estrés, como la respiración profunda o la atención plena.',
      },
      {
        id: 'actividad-de-bienestar',
        text: 'Organizo o participo en una actividad que promueva el bienestar mental, como un día de juegos al aire libre o una sesión de cuentos.',
      },
      {
        id: 'materiales-de-concientizacion',
        text: 'Creo materiales de concientización sobre la salud mental para mi escuela o manada, como carteles o una presentación.',
      },
      {
        id: 'dialogo-grupal',
        text: 'Facilito o participo en un diálogo grupal sobre la importancia de cuidar nuestra salud mental y compartir nuestras experiencias y emociones.',
      },
    ],
  },
  {
    id: 'cubs-defensor-del-planeta',
    slug: 'defensor-del-planeta',
    name: 'Defensor del Planeta',
    branch: 'CUBS',
    category: 'service',
    badge: 'defensor-del-planeta.svg',
    description:
      'Nuestro planeta necesita héroes que cuiden de él. Al convertirte en Defensor del Planeta, aprenderás sobre reciclaje, compostaje y cómo reutilizar materiales para darles una nueva vida. Descubre cómo puedes hacer una diferencia real en tu comunidad y contribuir a un mundo más verde y sostenible.',
    keywords: [
      'reciclar',
      'compost',
      'basura',
      'plantar árboles',
      'manualidades',
      'medio ambiente',
      'tierra',
      'plantas',
    ],
    requirements: [
      {
        id: 'actividad-de-reciclaje',
        text: 'Participar en una actividad de reciclaje y explicar los diferentes tipos de materiales reciclables.',
      },
      { id: 'compost-durante-un-mes', text: 'Crear y cuidar un pequeño compost durante un mes.' },
      {
        id: 'arte-con-materiales-reciclados',
        text: 'Realizar un proyecto de arte usando materiales reciclados.',
      },
      {
        id: 'visita-a-centro-de-reciclaje',
        text: 'Visitar un centro de reciclaje o planta de tratamiento y compartir la experiencia con la manada.',
      },
      {
        id: 'plantar-y-cuidar',
        text: 'Plantar y cuidar un árbol o una planta en casa o en la escuela.',
      },
    ],
  },
  {
    id: 'cubs-civismo',
    slug: 'civismo',
    name: 'Civismo',
    branch: 'CUBS',
    category: 'service',
    badge: 'civismo.svg',
    description:
      'Respetar los símbolos patrios, quererlos como lo hicieron todos nuestros grandes héroes nacionales es muy importante y debemos imitarlos.',
    keywords: [
      'bandera',
      'escudo',
      'himno nacional',
      'héroes',
      'patria',
      'independencia',
      'desfiles',
      'historia de bolivia',
    ],
    requirements: [
      {
        id: 'historia-de-bandera-y-escudo',
        text: 'Sé cuál es la historia y los procesos que tuvieron la bandera y el escudo nacional.',
      },
      {
        id: 'simbolos-de-cinco-departamentos',
        text: 'Conozco las banderas y escudos de cinco departamentos.',
      },
      {
        id: 'simbolos-patrios',
        text: 'Sé cuáles son los símbolos patrios de mi país, los respeto y busco datos interesantes sobre ellos.',
      },
      {
        id: 'autores-y-estrofas-del-himno',
        text: 'Sé quiénes son los autores del himno nacional y puedo cantar todas las estrofas.',
      },
      {
        id: 'himnos-departamentales-y-otros',
        text: 'Conozco los himnos de dos departamentos y el himno a la madre o a la bandera.',
      },
      {
        id: 'acta-de-la-independencia',
        text: 'Sé cuándo, dónde y quiénes firmaron el Acta de la Independencia y conozco las causas.',
      },
      {
        id: 'historia-y-personajes-de-bolivia',
        text: 'Conozco la historia de Bolivia, así como la vida de los personajes más importantes de la independencia.',
      },
    ],
  },
  {
    id: 'cubs-cocinero',
    slug: 'cocinero',
    name: 'Cocinero',
    branch: 'CUBS',
    category: 'service',
    badge: 'cocinero.svg',
    description:
      'Cocinar es una habilidad esencial y divertida que te permite crear deliciosas comidas para ti y tu familia. Al aprender a cocinar, puedes explorar diferentes ingredientes, desarrollar creatividad en la cocina y entender la importancia de una alimentación saludable.',
    keywords: [
      'cocinar',
      'recetas',
      'comida',
      'desayuno',
      'postres',
      'ollas',
      'ingredientes',
      'chef',
    ],
    requirements: [
      {
        id: 'seguridad-e-higiene-en-cocina',
        text: 'Conozco las normas básicas de seguridad e higiene en la cocina y las aplico mientras cocino.',
      },
      {
        id: 'utensilios-y-electrodomesticos',
        text: 'Identifico y uso correctamente los utensilios y electrodomésticos básicos de cocina.',
      },
      {
        id: 'tres-recetas-sencillas',
        text: 'Preparo al menos tres recetas sencillas, incluyendo una para el desayuno, una para el almuerzo y una para la cena.',
      },
      {
        id: 'alimentacion-equilibrada',
        text: 'Investigo y explico la importancia de una alimentación equilibrada y saludable.',
      },
      {
        id: 'menu-familiar-o-de-manada',
        text: 'Ayudo a planificar y preparar un menú para una comida familiar o una actividad de la manada.',
      },
      {
        id: 'dos-tecnicas-de-cocina',
        text: 'Aprendo y demuestro al menos dos técnicas básicas de cocina, como cortar vegetales y batir huevos.',
      },
      {
        id: 'cocina-con-la-manada',
        text: 'Organizo y participo en una actividad de cocina con mis compañeros de manada, preparando una receta y compartiéndola con el grupo.',
      },
    ],
  },
  {
    id: 'cubs-educador-vial',
    slug: 'educador-vial',
    name: 'Educador Vial',
    branch: 'CUBS',
    category: 'service',
    badge: 'educador-vial.svg',
    description:
      'Ser un educador vial significa aprender y enseñar a otros sobre la importancia de la seguridad en las calles y carreteras. Al conocer las normas de tráfico y las señales viales, puedes ayudar a prevenir accidentes y promover un comportamiento responsable en los demás.',
    keywords: [
      'semáforo',
      'señales de tránsito',
      'calles',
      'autos',
      'bicicleta',
      'peatones',
      'cinturón de seguridad',
      'paso de cebra',
    ],
    requirements: [
      {
        id: 'senales-de-transito',
        text: 'Conozco las principales señales de tránsito y su significado.',
      },
      {
        id: 'normas-de-seguridad-vial',
        text: 'Aprendo y demuestro las normas básicas de seguridad vial para peatones, ciclistas y pasajeros.',
      },
      {
        id: 'observacion-de-transito',
        text: 'Participo en una actividad de observación de tránsito en mi comunidad y registro mis observaciones sobre el comportamiento de los usuarios de la vía.',
      },
      {
        id: 'cartel-o-folleto-vial',
        text: 'Diseña un cartel o folleto sobre la importancia de la seguridad vial y distribúyelo en tu escuela o comunidad.',
      },
      {
        id: 'actividad-educativa-vial',
        text: 'Organizo y llevo a cabo una actividad educativa sobre seguridad vial con mi manada o en mi escuela, incluyendo juegos y simulaciones.',
      },
      {
        id: 'cinturon-y-otros-dispositivos',
        text: 'Investigo y presento sobre la importancia del uso del cinturón de seguridad y otros dispositivos de seguridad en los vehículos.',
      },
    ],
  },
  {
    id: 'cubs-guardian-de-la-salud',
    slug: 'guardian-de-la-salud',
    name: 'Guardián de la Salud',
    branch: 'CUBS',
    category: 'service',
    badge: 'guardian-de-la-salud.svg',
    description:
      'Mantenerse saludable es fundamental para disfrutar de la vida al máximo. Como Guardián de la Salud, aprenderás sobre nutrición adecuada, participarás en divertidas actividades físicas y descubrirás técnicas de relajación que te ayudarán a manejar el estrés. ¡Prepárate para ser un ejemplo de vida saludable en tu manada!',
    keywords: [
      'ejercicio',
      'deporte',
      'comida sana',
      'frutas y verduras',
      'estiramientos',
      'relajación',
      'nutrición',
      'cuerpo sano',
    ],
    requirements: [
      {
        id: 'diario-de-alimentos',
        text: 'Diseñar un diario de alimentos para una semana y discutir su valor nutricional.',
      },
      { id: 'evento-deportivo', text: 'Organizar y participar en un evento deportivo simple.' },
      {
        id: 'dos-tecnicas-de-relajacion',
        text: 'Aprender y demostrar dos técnicas de relajación y discutir sus beneficios.',
      },
      {
        id: 'ejercicios-de-estiramiento',
        text: 'Identificar y realizar ejercicios de estiramiento adecuados para niños.',
      },
      { id: 'receta-saludable', text: 'Preparar y compartir una receta saludable con la manada.' },
    ],
  },
  {
    id: 'cubs-guia',
    slug: 'guia',
    name: 'Guía',
    branch: 'CUBS',
    category: 'service',
    badge: 'guia.svg',
    description:
      '¿Alguna vez te sentiste perdido? Así es como se sienten muchas personas en la ciudad, ya sean de esta misma, del campo o extranjeros, pero con esta especialidad los podrás ayudar y ayudarte a ti mismo.',
    keywords: [
      'turismo',
      'turistas',
      'ciudad',
      'direcciones',
      'barrio',
      'lugares turísticos',
      'danzas típicas',
      'platos típicos',
    ],
    requirements: [
      {
        id: 'indicaciones-corteses',
        text: 'Soy capaz de dar indicaciones de algún lugar en forma cortés.',
      },
      { id: 'barrio-y-ciudad', text: 'Conozco bien mi barrio y mi ciudad.' },
      {
        id: 'contactos-de-urgencia',
        text: 'Conozco las direcciones y teléfonos de urgencia como la policía, bomberos, ambulancias, etc.',
      },
      {
        id: 'lugares-utiles-mas-cercanos',
        text: 'Conozco las direcciones más cercanas de teléfonos públicos, farmacias, clínicas u hospitales, policía, gasolineras, etc.',
      },
      {
        id: 'lugares-turisticos-e-historicos',
        text: 'Conozco cinco lugares de interés turístico y cinco de interés histórico de mi ciudad.',
      },
      {
        id: 'lo-caracteristico-del-departamento',
        text: 'Conozco todo lo característico de mi departamento como danzas, trajes y platos típicos, y dónde encontrarlos.',
      },
    ],
  },
  {
    id: 'cubs-gerente-de-hogar',
    slug: 'gerente-de-hogar',
    name: 'Gerente de Hogar',
    branch: 'CUBS',
    category: 'service',
    badge: 'gerente-de-hogar.svg',
    description:
      'Ayudar en casa es muy importante tanto para ti como para tu familia; dentro de tu propia casa puedes hacer mucho por los demás, especialmente por tus seres queridos.',
    keywords: [
      'casa',
      'limpiar',
      'ordenar',
      'tender la cama',
      'barrer',
      'lavar platos',
      'pintar paredes',
      'ayudar en casa',
    ],
    requirements: [
      {
        id: 'tareas-hogarenas',
        text: 'Ayudo en las principales tareas hogareñas como la limpieza y el orden.',
      },
      { id: 'cama-barrer-y-sacudir', text: 'Sé cómo hacer la cama, barrer y sacudir un cuarto.' },
      {
        id: 'ventanas-trastos-y-grasas',
        text: 'Conozco y practico algunas formas de limpiar ventanas, lavar trastos de cocina y eliminar grasas.',
      },
      {
        id: 'orden-de-mis-pertenencias',
        text: 'Mantengo en orden mis pertenencias sin esperar que me lo pidan.',
      },
      {
        id: 'orden-donde-me-encuentro',
        text: 'Ayudo a mantener el orden en los lugares en que me encuentro: casa, escuela, manada, etc.',
      },
      {
        id: 'arreglos-del-hogar',
        text: 'Soy capaz de pintar paredes, barnizar muebles, colocar vidrios, cambiar focos, destapar un caño obstruido y podar árboles.',
      },
    ],
  },
  {
    id: 'cubs-primeros-auxilios',
    slug: 'primeros-auxilios',
    name: 'Primeros Auxilios',
    branch: 'CUBS',
    category: 'service',
    badge: 'primeros-auxilios.svg',
    description:
      'Esta especialidad es muy importante ya que tiene gran valor dentro de la manada, en el colegio y la casa. Con ella podrás prevenir accidentes y ayudar bastante si alguna vez ocurre uno.',
    keywords: [
      'heridas',
      'vendas',
      'botiquín',
      'curar',
      'emergencias',
      'accidentes',
      'fracturas',
      'ambulancia',
    ],
    requirements: [
      {
        id: 'tecnicas-basicas-y-evaluacion',
        text: 'Conozco y puedo aplicar las técnicas básicas de primeros auxilios, incluyendo la evaluación de la escena y la víctima.',
      },
      {
        id: 'reanimacion-cardiopulmonar',
        text: 'Conozco las técnicas de reanimación cardiopulmonar (RCP) y sé cómo actuar en caso de una emergencia cardíaca.',
      },
      {
        id: 'heridas-y-hemorragias',
        text: 'Sé cómo tratar cortes, raspaduras, quemaduras y controlar hemorragias usando el equipo apropiado de un botiquín de primeros auxilios.',
      },
      {
        id: 'inmovilizar-fracturas-y-lesiones',
        text: 'Puedo inmovilizar fracturas y lesiones musculares o articulares de manera efectiva para prevenir daños adicionales antes de que llegue ayuda médica.',
      },
      {
        id: 'envenenamiento-asma-y-alergias',
        text: 'Tengo conocimiento y habilidades para manejar situaciones específicas como envenenamiento, ataques de asma y reacciones alérgicas graves.',
      },
      {
        id: 'simulacro-de-emergencia',
        text: 'Participo en un simulacro de emergencia, aplicando mis conocimientos y habilidades en un escenario controlado para evaluar mi preparación y capacidad de respuesta.',
      },
    ],
  },
  {
    id: 'cubs-promotor-de-la-paz',
    slug: 'promotor-de-la-paz',
    name: 'Promotor de la Paz',
    branch: 'CUBS',
    category: 'service',
    badge: 'promotor-de-la-paz.svg',
    description:
      'Promover la paz, ayudar a que el mundo viva en una completa armonía es lo que todos deseamos; tú puedes poner tu granito de arena para hacer que este gran sueño de todos sea una realidad.',
    keywords: [
      'derechos humanos',
      'derechos de los niños',
      'premio nobel',
      'naciones unidas',
      'amistad',
      'no violencia',
      'resolver peleas',
      'paloma',
    ],
    requirements: [
      {
        id: 'tres-personas-por-la-paz',
        text: 'Conozco la vida, ideales, etc. de tres personas que promovieron la paz en el mundo.',
      },
      {
        id: 'derechos-humanos-y-ninez',
        text: 'Conozco la Declaración Universal de los Derechos Humanos y los derechos de la niñez.',
      },
      {
        id: 'acontecimientos-a-favor-y-contra',
        text: 'Sé de tres acontecimientos que promovieron la paz mundial y de tres que fueron en contra.',
      },
      {
        id: 'ultimos-premios-nobel',
        text: 'Sé quiénes ganaron los últimos tres premios Nobel a la paz.',
      },
      {
        id: 'funciones-de-la-onu',
        text: 'Conozco las funciones de la ONU y sus dependencias en pro de la paz mundial.',
      },
      { id: 'proposito-de-la-unesco', text: 'Sé lo que es la UNESCO y cuál es su propósito.' },
    ],
  },
  {
    id: 'cubs-reciclador',
    slug: 'reciclador',
    name: 'Reciclador',
    branch: 'CUBS',
    category: 'service',
    badge: 'reciclador.svg',
    description:
      'Ayudar a que tu mundo esté limpio no es suficiente; los diferentes tipos de basura le hacen diferentes tipos de daños a nuestro planeta; lo que todos deberíamos hacer es aprender a reciclar nuestra basura para que de esta manera nos podamos deshacer adecuadamente de ella y así existan menos botaderos gigantes de basura.',
    keywords: [
      'basura',
      'botellas',
      'plástico',
      'papel y cartón',
      'reutilizar',
      'contenedores',
      'manualidades',
      'medio ambiente',
    ],
    requirements: [
      {
        id: 'principios-del-reciclaje',
        text: 'Entiendo los principios básicos del reciclaje, incluyendo la separación de materiales y el proceso de reciclado para diferentes tipos de residuos.',
      },
      {
        id: 'iniciativa-de-reciclaje',
        text: 'Organizo o participo en una iniciativa de reciclaje en mi escuela o comunidad, documentando el proceso y el impacto.',
      },
      {
        id: 'dos-objetos-utiles',
        text: 'Diseño y creo al menos dos objetos útiles a partir de materiales reciclados, demostrando creatividad y técnica.',
      },
      {
        id: 'centro-de-reciclaje-local',
        text: 'Visito un centro de reciclaje local para aprender sobre el manejo profesional de residuos y cómo se procesan los materiales reciclables.',
      },
      {
        id: 'sesion-o-taller-de-reciclaje',
        text: 'Desarrollo y presento una sesión informativa o taller sobre la importancia del reciclaje y técnicas efectivas, dirigido a otros lobatos o miembros de la comunidad.',
      },
      {
        id: 'habitos-y-metas',
        text: 'Reflexiono sobre mis hábitos personales relacionados con el consumo y el reciclaje, y establezco metas para mejorar mi impacto ambiental.',
      },
    ],
  },
];
