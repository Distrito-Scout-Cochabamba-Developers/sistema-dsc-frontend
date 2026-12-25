import type { Specialty } from '../../specialty.models';

/** Vida en Naturaleza de Lobatos, en el orden del manual. */
export const CUBS_NATURE: readonly Specialty[] = [
  {
    id: 'cubs-acuarista',
    slug: 'acuarista',
    name: 'Acuarista',
    branch: 'CUBS',
    category: 'nature',
    badge: 'acuarista.svg',
    description:
      'La cría de peces ornamentales es algo fácil de hacer que hará que tu hogar se vea cada vez más bonito.',
    keywords: ['peces', 'pecera', 'acuario', 'agua', 'mascotas'],
    requirements: [
      {
        id: 'acuario-en-casa',
        text: 'Mantengo en casa un acuario bien conformado.',
      },
      {
        id: 'especies-de-peces-y-plantas',
        text: 'Conozco 10 especies de peces tropicales, 5 peces de agua fría y 5 plantas acuáticas.',
      },
      {
        id: 'peces-oviparos-y-viviparos',
        text: 'Puedo diferenciar los peces ovíparos de los vivíparos.',
      },
      {
        id: 'montaje-de-un-acuario',
        text: 'Ayudo a montar un acuario, seleccionando el equipo necesario (filtro, calentador, iluminación) y los decorativos adecuados.',
      },
      {
        id: 'alimentos-alternativos',
        text: 'Puedo preparar alimentos alternativos.',
      },
      {
        id: 'enfermedades-de-los-peces',
        text: 'Sé cuáles son las enfermedades más importantes que les pueden dar y por qué.',
      },
      {
        id: 'cuidados-de-los-peces',
        text: 'Conozco los cuidados de alimentación, tipo de agua y temperatura que deben tener mis peces.',
      },
    ],
  },
  {
    id: 'cubs-acechador',
    slug: 'acechador',
    name: 'Acechador',
    branch: 'CUBS',
    category: 'nature',
    badge: 'acechador.svg',
    description:
      'El acecho es una habilidad que te permite observar y aprender sobre la naturaleza y tu entorno sin ser detectado. Al desarrollar esta capacidad, puedes descubrir los secretos de los animales y plantas, mejorar tu atención y agudizar tus sentidos.',
    keywords: ['camuflaje', 'esconderse', 'sigilo', 'animales', 'observar', 'huellas', 'silencio'],
    requirements: [
      {
        id: 'seguridad-y-respeto',
        text: 'Conozco y practico las normas básicas de seguridad y respeto al realizar actividades de acecho.',
      },
      {
        id: 'camuflaje-y-movimiento-silencioso',
        text: 'Aprendo y demuestro al menos tres técnicas de camuflaje y movimiento silencioso en la naturaleza.',
      },
      {
        id: 'comportamiento-de-animales',
        text: 'Observo y registro el comportamiento de al menos cinco animales diferentes en su hábitat natural, sin ser detectado.',
      },
      {
        id: 'cinco-plantas-encontradas',
        text: 'Identifico y describo al menos cinco plantas diferentes encontradas durante mis actividades de acecho.',
      },
      {
        id: 'acecho-nocturno',
        text: 'Participo en una actividad nocturna de acecho con mi manada, utilizando técnicas de sigilo y observación.',
      },
      {
        id: 'recorrido-de-acecho',
        text: 'Diseña y realiza un recorrido de acecho en un área natural, señalando los lugares clave para observar la fauna y flora sin ser visto.',
      },
    ],
  },
  {
    id: 'cubs-avicultor',
    slug: 'avicultor',
    name: 'Avicultor',
    branch: 'CUBS',
    category: 'nature',
    badge: 'avicultor.svg',
    description:
      'El cuidado de aves es una actividad que te permite aprender sobre estas fascinantes criaturas, desarrollar responsabilidad y disfrutar de la compañía de tus amigos emplumados. Al convertirte en avicultor, puedes descubrir las diferentes especies de aves, sus hábitos y cómo proporcionarles un entorno saludable y feliz.',
    keywords: ['aves', 'pájaros', 'gallinas', 'pollitos', 'huevos', 'plumas', 'jaula'],
    requirements: [
      {
        id: 'especies-de-aves-domesticas',
        text: 'Conozco e identifico al menos cinco especies diferentes de aves domésticas y sus características.',
      },
      {
        id: 'plan-de-alimentacion',
        text: 'Aprendo sobre la alimentación adecuada para las aves y preparo un plan de alimentación para las especies que cuido.',
      },
      {
        id: 'higiene-y-seguridad',
        text: 'Conozco y practico las normas básicas de higiene y seguridad en el cuidado de aves.',
      },
      {
        id: 'limpieza-del-habitat',
        text: 'Ayudo a mantener limpio y seguro el hábitat de las aves, incluyendo la limpieza de jaulas o aviarios.',
      },
      {
        id: 'comportamiento-y-salud',
        text: 'Observo y registro el comportamiento de las aves, prestando atención a su salud y bienestar.',
      },
      {
        id: 'juguete-para-aves',
        text: 'Diseña y construye un juguete o elemento de enriquecimiento para el hábitat de las aves, asegurándote de que sea seguro y beneficioso para ellas.',
      },
    ],
  },
  {
    id: 'cubs-cabuyeria',
    slug: 'cabuyeria',
    name: 'Cabuyería',
    branch: 'CUBS',
    category: 'nature',
    badge: 'cabuyeria.svg',
    description:
      'Aprender cabuyería te permite dominar el uso de cuerdas y nudos, habilidades esenciales para la vida al aire libre y muchas actividades diarias. Al conocer y practicar diferentes nudos, puedes construir estructuras, asegurar cargas y resolver problemas prácticos de manera creativa y efectiva.',
    keywords: ['nudos', 'cuerdas', 'sogas', 'atar', 'amarrar', 'lazos'],
    requirements: [
      {
        id: 'seguridad-con-cuerdas',
        text: 'Conozco y practico las normas básicas de seguridad al trabajar con cuerdas.',
      },
      {
        id: 'cinco-nudos-basicos',
        text: 'Aprendo y demuestro al menos cinco nudos básicos, incluyendo el nudo llano, el nudo de ocho, el nudo de rizo, el nudo de pescador y el nudo de as de guía.',
      },
      {
        id: 'proyectos-con-nudos',
        text: 'Realizo al menos dos proyectos prácticos que utilicen los nudos aprendidos, como la construcción de una estructura simple o la creación de una cuerda de rescate.',
      },
      {
        id: 'enrollado-y-almacenamiento',
        text: 'Aprendo y practico el enrollado y almacenamiento adecuado de cuerdas para evitar enredos y daños.',
      },
      {
        id: 'competencia-de-nudos',
        text: 'Participo en una actividad de competencia amistosa de nudos con mis compañeros de manada.',
      },
      {
        id: 'historia-de-los-nudos',
        text: 'Investigo y presento sobre la historia y el uso de los nudos en diferentes culturas y profesiones.',
      },
    ],
  },
  {
    id: 'cubs-campista',
    slug: 'campista',
    name: 'Campista',
    branch: 'CUBS',
    category: 'nature',
    badge: 'campista.svg',
    description:
      'El campismo es una emocionante aventura que te permite explorar la naturaleza, desarrollar habilidades de supervivencia y disfrutar del aire libre con tus amigos. Al aprender sobre campismo, puedes descubrir cómo vivir en armonía con el entorno natural, prepararte para diversas situaciones y divertirte mientras creas recuerdos inolvidables.',
    keywords: [
      'campamento',
      'acampar',
      'carpa',
      'mochila',
      'fogata',
      'dormir afuera',
      'aire libre',
    ],
    requirements: [
      {
        id: 'seguridad-al-acampar',
        text: 'Conozco y practico las normas básicas de seguridad y respeto al acampar.',
      },
      {
        id: 'montar-una-carpa',
        text: 'Aprendo y demuestro cómo montar y desmontar una carpa con la ayuda de mis compañeros de manada o bajo la supervisión de un adulto.',
        safetyExcerpt:
          'con la ayuda de mis compañeros de manada o bajo la supervisión de un adulto',
      },
      {
        id: 'mochila-de-campamento',
        text: 'Preparo una mochila adecuada para un campamento, incluyendo ropa, alimentos, agua y equipo necesario.',
      },
      {
        id: 'acantonamiento-con-la-manada',
        text: 'Participo en una actividad de acantonamiento con mi manada.',
      },
      {
        id: 'cocina-en-el-campamento',
        text: 'Aprendo y practico cómo organizar y mantener un área de cocina en el campamento, incluyendo la preparación de alimentos sencillos.',
      },
      {
        id: 'caminata-o-exploracion',
        text: 'Participo en una caminata o exploración durante el campamento, observando y registrando la flora y fauna del lugar.',
      },
    ],
  },
  {
    id: 'cubs-ecologista',
    slug: 'ecologista',
    name: 'Ecologista',
    branch: 'CUBS',
    category: 'nature',
    badge: 'ecologista.svg',
    description:
      'Promover el cuidado de la naturaleza con nuestro ejemplo para que podamos hacer de este un mundo mejor es muy necesario.',
    keywords: [
      'medio ambiente',
      'reciclar',
      'basura',
      'limpieza',
      'cuidar el planeta',
      'contaminación',
      'ecología',
    ],
    requirements: [
      {
        id: 'funciones-de-un-ecologista',
        text: 'Sé cuáles son las funciones que desempeña un ecologista y practico una de ellas.',
      },
      {
        id: 'organizaciones-ambientales',
        text: 'Conozco las organizaciones de protección al medio ambiente de mi país y las 3 principales del mundo.',
      },
      {
        id: 'flora-y-fauna-del-pais',
        text: 'Conozco la flora y fauna de mi país.',
      },
      {
        id: 'lugares-limpios',
        text: 'Mantengo siempre limpios los lugares que visito, ya sea con mi familia, la escuela o la manada.',
      },
      {
        id: 'impulso-de-actividades-ambientales',
        text: 'Impulso en mi familia, la escuela y en la manada a realizar actividades para cuidar el medio ambiente.',
      },
      {
        id: 'ecoclubs',
        text: 'Sé lo que son los ecoclubs y a qué se dedican.',
      },
      {
        id: 'campana-a-limpiar-el-mundo',
        text: 'Participo activamente de la campaña «A Limpiar el Mundo».',
      },
    ],
  },
  {
    id: 'cubs-entomologo',
    slug: 'entomologo',
    name: 'Entomólogo',
    branch: 'CUBS',
    category: 'nature',
    badge: 'entomologo.svg',
    description:
      'Saber cómo viven los insectos en ese maravilloso mundo en el que viven es algo que tú puedes descubrir.',
    keywords: [
      'insectos',
      'bichos',
      'mariposas',
      'hormigas',
      'escarabajos',
      'abejas',
      'insectario',
    ],
    requirements: [
      {
        id: 'insectos-beneficos-y-perjudiciales',
        text: 'Conozco la diferencia de insectos benéficos y perjudiciales, puedo dar varios ejemplos.',
      },
      {
        id: 'clasificacion-de-los-insectos',
        text: 'Sé cuál es la forma de clasificación de los insectos y sus fundamentos.',
      },
      {
        id: 'insectario-propio',
        text: 'Tengo un insectario que elaboré yo mismo en óptimas condiciones, con por lo menos 20 especies distintas, de las cuales puedo explicar sus características y hábitos.',
      },
      {
        id: 'metamorfosis',
        text: 'Sé qué es la metamorfosis, he observado y tomado abundantes de una (ej.: mariposa, mosca, escarabajo).',
        omissionNote:
          'Falta una palabra después de «abundantes». Pregunta a tu dirigente qué debes tomar.',
      },
      {
        id: 'colecta-de-insectos',
        text: 'Durante un campamento, acantonamiento o excursión, hice una colecta de insectos para aumentar mi insectario.',
      },
    ],
  },
  {
    id: 'cubs-excursionista',
    slug: 'excursionista',
    name: 'Excursionista',
    branch: 'CUBS',
    category: 'nature',
    badge: 'excursionista.svg',
    description:
      'El excursionismo es una actividad divertida y saludable que te permite explorar la naturaleza, descubrir nuevos lugares y aprender sobre el entorno natural. Al convertirte en excursionista, puedes desarrollar habilidades de orientación, resistencia física y trabajo en equipo.',
    keywords: ['caminar', 'caminata', 'paseo', 'montaña', 'sendero', 'mochila', 'brújula', 'mapa'],
    requirements: [
      {
        id: 'seguridad-en-excursiones',
        text: 'Conozco y practico las normas básicas de seguridad y respeto al realizar excursiones.',
      },
      {
        id: 'mochila-de-excursion',
        text: 'Aprendo y demuestro cómo preparar una mochila adecuada para una excursión, incluyendo agua, alimentos, ropa adecuada y equipo necesario.',
      },
      {
        id: 'dos-excursiones',
        text: 'Participo en al menos dos excursiones con mi manada, cada una de al menos una hora de duración, registrando mis observaciones sobre la flora y fauna que encuentro.',
      },
      {
        id: 'metodos-de-orientacion',
        text: 'Aprendo y practico al menos dos métodos básicos de orientación, como el uso de una brújula y la lectura de un mapa simple.',
      },
      {
        id: 'limpieza-de-un-sendero',
        text: 'Organizo y participo en una actividad de limpieza de un sendero o área natural, recogiendo basura y aprendiendo sobre la importancia de dejar el lugar mejor de lo que lo encontramos.',
      },
    ],
  },
  {
    id: 'cubs-forestal',
    slug: 'forestal',
    name: 'Forestal',
    branch: 'CUBS',
    category: 'nature',
    badge: 'forestal.svg',
    description:
      'Cuidar los bosques y aprender sobre los árboles y plantas que los habitan es una aventura fascinante. Como forestal, puedes descubrir la importancia de los bosques para nuestro planeta, cómo cuidar de ellos y cómo ayudar a conservarlos para el futuro.',
    keywords: ['árboles', 'bosque', 'plantar árboles', 'hojas', 'madera', 'selva'],
    requirements: [
      {
        id: 'arboles-y-plantas-comunes',
        text: 'Conozco e identifico al menos cinco especies de árboles y plantas comunes en mi región.',
      },
      {
        id: 'importancia-de-los-bosques',
        text: 'Aprendo sobre la importancia de los bosques para el medio ambiente, incluyendo su papel en la producción de oxígeno y el hábitat para la vida silvestre.',
      },
      {
        id: 'plantacion-de-arboles',
        text: 'Participo en al menos dos actividades de plantación de árboles o mantenimiento de áreas verdes en mi comunidad.',
      },
      {
        id: 'cuidado-de-un-arbol-joven',
        text: 'Aprendo y practico cómo cuidar un árbol joven, incluyendo el riego, la protección y el seguimiento de su crecimiento.',
      },
      {
        id: 'especie-en-peligro',
        text: 'Investigo y presento sobre una especie de árbol o planta en peligro de extinción en mi región y cómo podemos ayudar a protegerla.',
      },
      {
        id: 'caminata-por-el-bosque',
        text: 'Participo en una caminata por el bosque con mi manada, observando y registrando la flora y fauna que encuentro.',
      },
    ],
  },
  {
    id: 'cubs-horticultor',
    slug: 'horticultor',
    name: 'Horticultor',
    branch: 'CUBS',
    category: 'nature',
    badge: 'horticultor.svg',
    description:
      'La horticultura es el arte de cultivar plantas y cuidar de un jardín. Como horticultor, puedes aprender cómo las plantas crecen, descubrir la alegría de cultivar tus propias flores, frutas y verduras, y entender la importancia de la agricultura en nuestra vida diaria.',
    keywords: ['huerto', 'verduras', 'frutas', 'semillas', 'cosecha', 'sembrar', 'cultivar'],
    requirements: [
      {
        id: 'seguridad-e-higiene',
        text: 'Conozco y practico las normas básicas de seguridad e higiene al trabajar en el jardín.',
      },
      {
        id: 'plantas-para-cultivar',
        text: 'Identifico y aprendo sobre al menos cinco tipos de plantas que se pueden cultivar en mi región, incluyendo flores, frutas y verduras.',
      },
      {
        id: 'jardin-o-huerto',
        text: 'Preparo un pequeño jardín o huerto en casa o en la escuela, eligiendo un lugar adecuado, preparando el suelo y plantando semillas o plantas.',
      },
      {
        id: 'cuidado-de-las-plantas',
        text: 'Aprendo y demuestro cómo cuidar de las plantas, incluyendo el riego, la fertilización y el control de plagas de manera natural.',
      },
      {
        id: 'recoleccion-y-cosecha',
        text: 'Participo en al menos dos actividades de recolección de frutos o verduras en mi huerto, aprendiendo sobre el momento adecuado para la cosecha.',
      },
      {
        id: 'importancia-de-la-horticultura',
        text: 'Investigo y presento sobre la importancia de la horticultura para el medio ambiente y la alimentación saludable.',
      },
    ],
  },
  {
    id: 'cubs-jardinero',
    slug: 'jardinero',
    name: 'Jardinero',
    branch: 'CUBS',
    category: 'nature',
    badge: 'jardinero.svg',
    description:
      'Cuidar un jardín es una actividad divertida y educativa que te permite estar en contacto con la naturaleza. Como jardinero, puedes aprender sobre diferentes plantas, cómo crecen y cómo cuidarlas.',
    keywords: ['plantas', 'flores', 'jardín', 'sembrar', 'regar', 'macetas', 'podar', 'arbustos'],
    requirements: [
      {
        id: 'seguridad-e-higiene',
        text: 'Conozco y practico las normas básicas de seguridad e higiene al trabajar en el jardín.',
      },
      {
        id: 'plantas-ornamentales',
        text: 'Identifico y aprendo sobre al menos cinco tipos de plantas ornamentales comunes en mi región, incluyendo flores y arbustos.',
      },
      {
        id: 'diseno-de-un-jardin',
        text: 'Diseña un pequeño jardín ornamental, eligiendo las plantas adecuadas y organizándolas de manera atractiva.',
      },
      {
        id: 'cuidado-de-las-plantas',
        text: 'Aprendo y demuestro cómo cuidar de las plantas ornamentales, incluyendo el riego, la poda y el control de plagas de manera natural.',
      },
      {
        id: 'embellecimiento-del-jardin',
        text: 'Participo en al menos dos actividades de embellecimiento del jardín, como la plantación de flores y la colocación de decoraciones.',
      },
      {
        id: 'importancia-de-los-jardines',
        text: 'Investigo y presento sobre la importancia de los jardines ornamentales para la biodiversidad y el bienestar humano.',
      },
    ],
  },
  {
    id: 'cubs-pionerias',
    slug: 'pionerias',
    name: 'Pionerías',
    branch: 'CUBS',
    category: 'nature',
    badge: 'pionerias.svg',
    description:
      'El poder realizar algunas construcciones útiles para un campamento o acantonamiento es algo que todo buen lobato debería poder hacer.',
    keywords: [
      'construir',
      'construcciones',
      'amarres',
      'troncos',
      'palos',
      'campamento',
      'herramientas',
    ],
    requirements: [
      {
        id: 'especialidad-de-cabuyeria',
        text: 'He obtenido mi especialidad de cabuyería.',
        prerequisiteIds: ['cubs-cabuyeria'],
      },
      {
        id: 'nudos-amarres-y-herramientas',
        text: 'Sé hacer uso correcto de dos nudos y los amarres cuadrado, redondo, diagonal y trípode y las herramientas necesarias.',
      },
      {
        id: 'tres-anclajes',
        text: 'Realizo sin dificultad 3 anclajes diferentes.',
      },
      {
        id: 'construcciones-con-canahuecas',
        text: 'Puedo construir correctamente con cañahuecas un basurero, un portazapatos, un portapañoletas, un tendedero y un lavaplatos utilizando los amarres correctos.',
      },
      {
        id: 'mejoras-en-el-cubil',
        text: 'He apoyado a que mi cubil se vea mejor y esté más ordenado realizando algunas construcciones, ya sea en un acantonamiento o campamento.',
      },
    ],
  },
  {
    id: 'cubs-transmisionista',
    slug: 'transmisionista',
    name: 'Transmisionista',
    branch: 'CUBS',
    category: 'nature',
    badge: 'transmisionista.svg',
    description:
      'La transmisión de mensajes usando códigos es una habilidad emocionante que te permite comunicarte de manera secreta y divertida. Como transmisionista, puedes aprender diferentes claves de comunicación y descubrir cómo transmitir mensajes en situaciones diversas.',
    keywords: ['mensajes secretos', 'claves', 'código morse', 'señales', 'códigos', 'espías'],
    requirements: [
      {
        id: 'tres-claves-de-mensajes',
        text: 'Aprendo y demuestro cómo utilizar al menos tres métodos de transmisión de mensajes cifrados, como la clave Eucalipto, la clave Murciélago y la clave Tip Top.',
      },
      {
        id: 'codigo-morse',
        text: 'Aprendo a usar el código Morse y demuestro cómo enviar y recibir mensajes simples utilizando este código.',
      },
      {
        id: 'sistema-de-comunicacion',
        text: 'Construyo y utilizo un sistema simple de comunicación, como un teléfono de cuerda o señales visuales, para transmitir mensajes cifrados a corta distancia.',
      },
      {
        id: 'actividad-grupal-de-mensajes',
        text: 'Participo en una actividad grupal de transmisión de mensajes cifrados con mi manada, utilizando diferentes métodos de comunicación.',
      },
      {
        id: 'historia-de-los-mensajes-cifrados',
        text: 'Investigo y presento sobre la historia y la importancia de la transmisión de mensajes cifrados en diferentes culturas y épocas.',
      },
      {
        id: 'juego-o-competencia',
        text: 'Participo en un juego o competencia de transmisión de mensajes cifrados, aplicando los métodos aprendidos.',
      },
    ],
  },
];
