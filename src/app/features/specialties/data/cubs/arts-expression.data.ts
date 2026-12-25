import type { Specialty } from '../../specialty.models';

/** Arte y Expresión de Lobatos, en el orden del manual. */
export const CUBS_ARTS_EXPRESSION: readonly Specialty[] = [
  {
    id: 'cubs-actor',
    slug: 'actor',
    name: 'Actor',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'actor.svg',
    description:
      'El teatro, la mímica, la expresión corporal son algunas de las formas que usa el ser humano para comunicarse y mostrar a los demás un mundo lleno de fantasías y sentimientos.',
    keywords: [
      'teatro',
      'obras de teatro',
      'actuar',
      'escenario',
      'disfraces',
      'maquillaje',
      'mímica',
      'personajes',
    ],
    requirements: [
      { id: 'historia-del-teatro', text: 'Tengo conocimientos sobre la historia del teatro.' },
      {
        id: 'tres-expresiones-del-teatro',
        text: 'Conozco tres expresiones del teatro y sus características.',
      },
      {
        id: 'reglas-del-buen-actor',
        text: 'Sé cuáles son las reglas para que un actor tenga un buen desempeño.',
      },
      {
        id: 'biografia-de-cinco-actores',
        text: 'Conozco la biografía de cinco actores nacionales.',
      },
      {
        id: 'obras-clasicas-y-nacionales',
        text: 'Conozco tres obras de teatro clásico y tres obras de teatro nacionales.',
      },
      {
        id: 'elementos-de-la-escena',
        text: 'Sé cuál es la importancia de la iluminación, vestuario, maquillaje, sonido y escenografía en una obra de teatro.',
      },
      {
        id: 'hablar-en-publico-y-dirigir',
        text: 'Demuestro que sé hablar en público, dirigir e invitar a que otros participen.',
      },
      {
        id: 'guion-y-obra-con-manada',
        text: 'Realizo un pequeño guion y organizo una pequeña obra de teatro con mi manada.',
      },
    ],
  },
  {
    id: 'cubs-artista-digital',
    slug: 'artista-digital',
    name: 'Artista Digital',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'artista-digital.svg',
    description:
      'El arte no conoce límites y la tecnología nos permite explorar nuevas formas de creatividad. En esta especialidad, usarás herramientas digitales para dibujar, pintar y animar tus propias creaciones. El Artista Digital es un creador moderno que sabe cómo expresar sus ideas y emociones a través del arte digital.',
    keywords: [
      'dibujar en tableta',
      'computadora',
      'animación',
      'diseño',
      'dibujos animados',
      'collage',
      'colores',
      'programas de dibujo',
    ],
    requirements: [
      {
        id: 'tres-obras-digitales',
        text: 'Crear tres obras de arte digital utilizando diferentes técnicas (pintura, collage, dibujo).',
      },
      { id: 'animacion-de-diez-segundos', text: 'Realizar una animación de al menos 10 segundos.' },
      {
        id: 'exposicion-de-obras',
        text: 'Participar en una exposición virtual o presencial con las obras creadas.',
      },
      {
        id: 'paleta-de-colores',
        text: 'Aprender sobre la paleta de colores y mostrar cómo se utilizan en el arte digital.',
      },
      { id: 'portafolio-digital', text: 'Crear un portafolio digital de sus trabajos.' },
    ],
  },
  {
    id: 'cubs-cineasta',
    slug: 'cineasta',
    name: 'Cineasta',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'cineasta.svg',
    description:
      'Las películas nos trasportan a un mundo mágico, ¿por qué no conocer mejor este mundo? El mundo del cine, el cómo se hacen las películas que tanto nos gustan.',
    keywords: [
      'películas',
      'cine',
      'videos',
      'grabar',
      'cámara',
      'guion',
      'efectos especiales',
      'director',
    ],
    requirements: [
      { id: 'historia-del-cine', text: 'Tengo conocimientos sobre la historia del cine.' },
      {
        id: 'principios-de-cinematografia',
        text: 'Conozco los principios básicos de la cinematografía, incluyendo tipos de planos, ángulos de cámara y movimientos.',
      },
      {
        id: 'guion-y-storyboard',
        text: 'Escribo un guion corto y diseño un storyboard para un proyecto de video, asegurando que la narrativa sea clara y coherente.',
      },
      {
        id: 'manejo-de-la-camara',
        text: 'Demuestro habilidad en el manejo de una cámara de video, grabando material que sigue los principios cinematográficos.',
      },
      {
        id: 'edicion-de-video',
        text: 'Edito el material grabado utilizando software de edición de video, añadiendo efectos, música y transiciones para mejorar la narrativa visual.',
      },
      {
        id: 'generos-de-peliculas',
        text: 'Sé a qué se refieren cuando hablan de una película: cómica, infantil, de acción, drama, romántica y de terror.',
      },
      {
        id: 'tres-peliculas-nacionales',
        text: 'Conozco tres películas nacionales, las he visto y puedo hablar algo sobre ellas.',
      },
    ],
  },
  {
    id: 'cubs-coleccionista',
    slug: 'coleccionista',
    name: 'Coleccionista',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'coleccionista.svg',
    description:
      'El Coleccionista se adentra en el arte de coleccionar y preservar objetos de interés, aprendiendo a valorar la historia y la singularidad de cada pieza. Este especialista desarrolla habilidades organizativas y de investigación mientras crea y mantiene una colección personal.',
    keywords: [
      'colección',
      'coleccionar',
      'figuritas',
      'monedas',
      'estampillas',
      'rocas',
      'juguetes',
      'álbum',
    ],
    requirements: [
      {
        id: 'tema-de-coleccion',
        text: 'Elijo un tema de colección que me interese, como monedas, estampillas, rocas o figuritas, y explico por qué lo seleccioné.',
      },
      {
        id: 'registro-de-la-coleccion',
        text: 'Registro cada ítem de mi colección, incluyendo detalles como origen, fecha y características especiales.',
      },
      {
        id: 'conservacion-de-objetos',
        text: 'Aprendo y aplico técnicas adecuadas para preservar y mantener los objetos de mi colección en buen estado.',
      },
      {
        id: 'exposicion-de-la-coleccion',
        text: 'Organizo una pequeña exposición de mi colección para mostrarla a mi manada, escuela o familia, explicando la importancia de cada objeto.',
      },
      {
        id: 'reflexion-sobre-coleccionar',
        text: 'Escribo una reflexión sobre cómo el proceso de coleccionar ha influido en mi apreciación por la historia o la cultura relacionada con los objetos coleccionados.',
      },
    ],
  },
  {
    id: 'cubs-costurero',
    slug: 'costurero',
    name: 'Costurero',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'costurero.svg',
    description:
      'El costurero sabe crear y reparar prendas y otros artículos de tela. El costurero combina técnicas de costura tradicionales con enfoques creativos para diseñar proyectos únicos y funcionales.',
    keywords: [
      'coser',
      'costura',
      'ropa',
      'aguja',
      'disfraces',
      'telas',
      'manualidades',
      'máquina de coser',
    ],
    requirements: [
      {
        id: 'herramientas-de-costura',
        text: 'Identifico y uso correctamente las herramientas básicas de costura, como agujas, hilos, tijeras y máquina de coser.',
      },
      {
        id: 'tecnicas-basicas-de-costura',
        text: 'Domino técnicas básicas de costura, incluyendo cosido a mano, uso de la máquina de coser y realización de costuras sencillas.',
      },
      {
        id: 'prenda-o-accesorio',
        text: 'Confecciono una prenda simple o un accesorio, como una bolsa, un cojín o un delantal, utilizando las técnicas.',
        omissionNote:
          'La frase queda incompleta: no dice qué técnicas usar. Pregunta a tu dirigente.',
      },
      {
        id: 'reparacion-de-prendas',
        text: 'Demuestro habilidades en la reparación de prendas, como coser un botón, arreglar un desgarro o ajustar el tamaño de una prenda.',
      },
      {
        id: 'proyecto-original',
        text: 'Diseño y realizo un proyecto original que muestre mi creatividad y habilidad en la costura, explicando el proceso y la inspiración detrás de mi trabajo.',
      },
      {
        id: 'costura-sostenible',
        text: 'Exploro y aplico prácticas de costura sostenible, como el reciclaje de telas y el uso eficiente de recursos.',
      },
    ],
  },
  {
    id: 'cubs-creador',
    slug: 'creador',
    name: 'Creador',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'creador.svg',
    description:
      'Adéntrate en el mundo digital y aprende a crear contenido interesante y educativo. Conviértete en un pequeño creador de contenido y comparte tus ideas y pasatiempos con otros a través de videos, fotos y publicaciones en línea.',
    keywords: [
      'videos',
      'redes sociales',
      'internet',
      'youtuber',
      'influencer',
      'celular',
      'grabar',
    ],
    requirements: [
      {
        id: 'seguridad-en-linea',
        text: 'Aprendo sobre la importancia de la seguridad en línea y cómo proteger mi información personal cuando creo y comparto contenido.',
      },
      {
        id: 'guion-o-plan',
        text: 'Creo un guion o plan para un video o una serie de fotos sobre un tema que me apasione, como un hobby, un deporte o una actividad educativa.',
      },
      {
        id: 'video-corto-o-fotos',
        text: 'Grabo y edito un video corto (máximo 3 minutos) o creo una serie de al menos cinco fotos, utilizando una cámara o un teléfono.',
      },
      {
        id: 'herramientas-de-edicion',
        text: 'Aprendo a usar herramientas básicas de edición de video o fotos para mejorar la calidad de mi contenido.',
      },
      {
        id: 'presentacion-y-retroalimentacion',
        text: 'Presento mi video o fotos a mi familia, amigos o grupo y obtengo retroalimentación sobre cómo mejorar mi contenido.',
      },
      {
        id: 'creador-famoso',
        text: 'Investigo sobre un creador de contenido famoso y lo que hace para atraer y mantener a su audiencia.',
      },
      {
        id: 'impacto-positivo',
        text: 'Reflexiono sobre el impacto positivo que puedo tener al crear contenido responsable y educativo, y cómo puedo seguir desarrollando mis habilidades como creador de contenido.',
      },
    ],
  },
  {
    id: 'cubs-escritor',
    slug: 'escritor',
    name: 'Escritor',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'escritor.svg',
    description:
      'Despierta tu imaginación y aprende a contar historias maravillosas. Conviértete en un pequeño escritor y descubre el poder de las palabras para crear mundos y personajes.',
    keywords: [
      'escribir',
      'cuentos',
      'historias',
      'poemas',
      'fábulas',
      'diario',
      'libros',
      'personajes',
    ],
    requirements: [
      {
        id: 'historia-original',
        text: 'Escribo una historia corta, un cuento o una fábula original, utilizando mi imaginación y creatividad.',
      },
      {
        id: 'diario-de-una-semana',
        text: 'Mantengo un diario durante una semana, escribiendo sobre mis experiencias, pensamientos y sueños.',
      },
      {
        id: 'resena-de-lectura',
        text: 'Leo un libro o un cuento corto y hago una reseña escrita, compartiendo mi opinión sobre la historia y los personajes.',
      },
      {
        id: 'taller-de-escritura',
        text: 'Participo en un taller de escritura creativa, donde aprendo técnicas y consejos para mejorar mi escritura.',
      },
      {
        id: 'poema-inspirado',
        text: 'Escribo un poema sobre un tema que me inspire, como la naturaleza, la amistad o la familia.',
      },
      {
        id: 'ilustracion-del-relato',
        text: 'Ilustro mi historia o poema con dibujos que ayuden a contar mi relato.',
      },
      {
        id: 'presentacion-de-escritos',
        text: 'Presento mi historia, poema o diario a mi grupo, familia o amigos y recibo retroalimentación sobre mi trabajo.',
      },
    ],
  },
  {
    id: 'cubs-dibujante',
    slug: 'dibujante',
    name: 'Dibujante',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'dibujante.svg',
    description:
      'Explora tu creatividad y aprende a expresarte a través del dibujo. Conviértete en un pequeño dibujante y descubre cómo puedes crear imágenes que cuenten historias y reflejen tus emociones.',
    keywords: [
      'dibujar',
      'dibujos',
      'lápices',
      'crayones',
      'cómics',
      'historietas',
      'caricaturas',
      'colorear',
    ],
    requirements: [
      {
        id: 'materiales-de-dibujo',
        text: 'Aprendo sobre los diferentes materiales y herramientas de dibujo, como lápices, crayones, marcadores y papel.',
      },
      {
        id: 'cinco-dibujos',
        text: 'Realizo al menos cinco dibujos sobre diferentes temas, como la naturaleza, los animales, las personas y los objetos.',
      },
      {
        id: 'taller-de-dibujo',
        text: 'Participo en un taller de dibujo o una clase de arte, aprendiendo técnicas básicas de dibujo y sombreado.',
      },
      {
        id: 'artista-famoso',
        text: 'Investigo y presento sobre un artista famoso y su estilo de dibujo, compartiendo ejemplos de su trabajo.',
      },
      {
        id: 'historieta-o-comic',
        text: 'Creo una historieta o un cómic corto, utilizando mis habilidades de dibujo para contar una historia.',
      },
      {
        id: 'visita-a-exposicion',
        text: 'Visito una galería de arte, un museo o una exposición de dibujos y comparto lo que aprendí con mi grupo.',
      },
      {
        id: 'exhibicion-propia',
        text: 'Organizo una pequeña exhibición de mis dibujos para mi familia, amigos o grupo, recibiendo retroalimentación sobre mi trabajo.',
      },
    ],
  },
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
  {
    id: 'cubs-filatelista',
    slug: 'filatelista',
    name: 'Filatelista',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'filatelista.svg',
    description:
      'Descubre el fascinante mundo de los sellos postales y aprende cómo coleccionarlos y apreciarlos. Conviértete en un pequeño filatelista y explora la historia y la cultura a través de estos pequeños pero significativos objetos.',
    keywords: ['sellos', 'estampillas', 'cartas', 'correo', 'colección', 'coleccionar', 'álbum'],
    requirements: [
      {
        id: 'que-es-la-filatelia',
        text: 'Aprendo qué es la filatelia y por qué las personas coleccionan sellos postales.',
      },
      {
        id: 'coleccion-de-veinte-sellos',
        text: 'Comienzo mi propia colección de sellos, recolectando al menos 20 sellos diferentes.',
      },
      {
        id: 'historia-de-sello-famoso',
        text: 'Investigo y presento sobre la historia de un sello postal famoso y su significado.',
      },
      {
        id: 'intercambio-de-sellos',
        text: 'Participo en un intercambio de sellos con otros coleccionistas o en una actividad relacionada con la filatelia.',
      },
      {
        id: 'organizacion-y-conservacion',
        text: 'Organizo y etiqueto mi colección de sellos, aprendiendo a manejar y conservar los sellos adecuadamente.',
      },
      {
        id: 'visita-filatelica',
        text: 'Visito una exposición filatélica, una tienda de sellos o hablo con un filatelista experimentado y comparto lo que aprendí con mi grupo.',
      },
      {
        id: 'sello-ficticio',
        text: 'Diseño un sello postal ficticio, incluyendo un dibujo y una breve descripción de su significado.',
      },
    ],
  },
  {
    id: 'cubs-folklore',
    slug: 'folklore',
    name: 'Folklore',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'folklore.svg',
    description:
      'Saber cuáles son las distintas formas que tienen las diferentes culturas de tu país para representarse es un saber que debería tener la mayoría de las personas.',
    keywords: [
      'bailar',
      'danzas',
      'música',
      'instrumentos',
      'tradiciones',
      'costumbres',
      'trajes típicos',
      'carnaval',
    ],
    requirements: [
      {
        id: 'instrumentos-autoctonos',
        text: 'Conozco el origen y características de cinco instrumentos autóctonos de mi región.',
      },
      {
        id: 'danzas-por-departamento',
        text: 'Conozco las características de las danzas típicas de cada departamento de mi país.',
      },
      {
        id: 'bailar-danza-tipica',
        text: 'Demuestro que sé bailar adecuadamente una danza típica del país.',
      },
      { id: 'cinco-grupos-folkloricos', text: 'Conozco 5 grupos folklóricos de mi país.' },
      {
        id: 'cinco-compositores-folcloricos',
        text: 'Sé cuáles son los cinco compositores folclóricos más importantes de mi país.',
      },
      {
        id: 'costumbres-y-folklore',
        text: 'Sé cuáles son las principales costumbres y folklore de mi país.',
      },
      {
        id: 'lengua-autoctona',
        text: 'Estoy aprendiendo a hablar alguna lengua autóctona de mi país.',
      },
    ],
  },
  {
    id: 'cubs-lector',
    slug: 'lector',
    name: 'Lector',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'lector.svg',
    description:
      'Descubre la magia de los libros y la alegría de la lectura. Conviértete en un pequeño lector y explora mundos fascinantes, conoce personajes inolvidables y aprende cosas nuevas a través de la lectura.',
    keywords: [
      'leer',
      'libros',
      'cuentos',
      'lectura',
      'biblioteca',
      'aventuras',
      'poesía',
      'librería',
    ],
    requirements: [
      {
        id: 'tres-libros-y-resumenes',
        text: 'Leo al menos tres libros de diferentes géneros (cuento, poesía, aventura, ciencia ficción, etc.) y escribo un breve resumen de cada uno.',
      },
      {
        id: 'diario-de-lectura',
        text: 'Mantengo un diario de lectura durante un mes, registrando los libros que he leído y mis pensamientos sobre ellos.',
      },
      {
        id: 'club-de-lectura',
        text: 'Participo en un club de lectura o en una actividad de lectura en grupo y comparto mis opiniones sobre los libros leídos.',
      },
      {
        id: 'autor-favorito',
        text: 'Investigo y presento sobre mi autor favorito, incluyendo información sobre su vida y sus obras.',
      },
      {
        id: 'resena-de-libro',
        text: 'Escribo y presento una reseña sobre uno de los libros que he leído, explicando por qué me gustó o no me gustó.',
      },
      {
        id: 'lectura-en-voz-alta',
        text: 'Participo en una actividad de lectura en voz alta, leyendo un cuento o poema a mi familia, amigos o grupo.',
      },
      {
        id: 'visita-a-biblioteca',
        text: 'Visito una biblioteca o librería, hablo con el bibliotecario o librero sobre recomendaciones de libros y comparto lo que aprendí con mi manada.',
      },
    ],
  },
  {
    id: 'cubs-marroquinero',
    slug: 'marroquinero',
    name: 'Marroquinero',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'marroquinero.svg',
    description:
      'Descubre el arte de trabajar con cuero y aprende a crear objetos útiles y decorativos. Conviértete en un pequeño marroquinero y desarrolla tus habilidades manuales mientras das vida a tus propias creaciones de cuero.',
    keywords: [
      'cuero',
      'manualidades',
      'llaveros',
      'pulseras',
      'bolsas',
      'billeteras',
      'artesanía',
      'pirograbado',
    ],
    requirements: [
      {
        id: 'tipos-de-cuero-y-herramientas',
        text: 'Aprendo sobre los diferentes tipos de cuero y sus usos, así como sobre las herramientas básicas necesarias para trabajar con cuero.',
      },
      {
        id: 'taller-de-marroquineria',
        text: 'Participo en un taller de marroquinería o una clase de manualidades, aprendiendo técnicas básicas de corte y costura del cuero.',
      },
      {
        id: 'proyecto-simple-de-cuero',
        text: 'Creo un proyecto simple de cuero, como un llavero, una pulsera o una pequeña bolsa.',
      },
      {
        id: 'historia-de-la-marroquineria',
        text: 'Investigo y presento sobre la historia de la marroquinería y su importancia en diferentes culturas.',
      },
      {
        id: 'decoracion-del-proyecto',
        text: 'Decoro mi proyecto de cuero con técnicas de estampado o pirograbado, aprendiendo a personalizar mis creaciones.',
      },
      {
        id: 'visita-a-tienda-o-marroquinero',
        text: 'Visito una tienda de artículos de cuero o hablo con un marroquinero y comparto lo que aprendí con mi grupo.',
      },
    ],
  },
  {
    id: 'cubs-musico',
    slug: 'musico',
    name: 'Músico',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'musico.svg',
    description:
      'Sumérgete en el maravilloso mundo de la música y descubre cómo puedes crear melodías y ritmos con diferentes instrumentos. Conviértete en un pequeño músico y disfruta de la alegría de tocar y compartir música.',
    keywords: [
      'música',
      'instrumentos',
      'cantar',
      'canciones',
      'guitarra',
      'flauta',
      'banda',
      'concierto',
    ],
    requirements: [
      {
        id: 'tipos-de-instrumentos',
        text: 'Aprendo sobre los diferentes tipos de instrumentos musicales y sus características.',
      },
      {
        id: 'tocar-cancion-simple',
        text: 'Elijo un instrumento musical y aprendo a tocar una canción simple.',
      },
      {
        id: 'clase-o-taller-de-musica',
        text: 'Participo en una clase de música o un taller donde aprendo técnicas básicas de interpretación.',
      },
      {
        id: 'compositor-o-musico-famoso',
        text: 'Investigo y presento sobre un compositor o músico famoso, compartiendo información sobre su vida y sus obras.',
      },
      {
        id: 'presentacion-musical',
        text: 'Toco una canción o pieza musical para mi familia, amigos o grupo, y recibo retroalimentación sobre mi interpretación.',
      },
      {
        id: 'musica-en-grupo',
        text: 'Participo en una actividad de grupo donde tocamos música juntos, como una banda o un coro.',
      },
      {
        id: 'concierto-o-recital',
        text: 'Asisto a un concierto o recital y comparto mi experiencia con mi grupo, explicando lo que más me gustó de la presentación.',
      },
    ],
  },
  {
    id: 'cubs-numismatica',
    slug: 'numismatica',
    name: 'Numismática',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'numismatica.svg',
    description:
      'La numismática es el estudio y la colección de monedas y billetes. Como numismático, puedes descubrir la historia y la cultura de diferentes países a través de su dinero, aprender sobre los distintos materiales y diseños de las monedas y billetes, y disfrutar de la emoción de coleccionar y clasificar tus hallazgos.',
    keywords: [
      'monedas',
      'billetes',
      'dinero',
      'colección',
      'coleccionar',
      'países',
      'monedas antiguas',
    ],
    requirements: [
      {
        id: 'historia-de-la-numismatica',
        text: 'Conozco la historia de la numismática y su importancia cultural y económica.',
      },
      {
        id: 'cinco-monedas-del-mundo',
        text: 'Identifico y aprendo sobre al menos cinco monedas de diferentes países, incluyendo sus características y el material del que están hechas.',
      },
      {
        id: 'coleccion-de-monedas-y-billetes',
        text: 'Creo una pequeña colección de monedas y billetes, organizándola y etiquetándola adecuadamente.',
      },
      {
        id: 'moneda-o-billete-historico',
        text: 'Investigo y presento sobre una moneda o billete histórico, explicando su importancia y contexto.',
      },
      {
        id: 'intercambio-de-monedas',
        text: 'Participo en una actividad de intercambio de monedas o billetes con mis compañeros de manada o en una feria de coleccionistas.',
      },
      {
        id: 'moneda-en-bolivia',
        text: 'Investigo y presento sobre la historia de la moneda en Bolivia y la historia de la Casa de la Moneda de Potosí, destacando su importancia histórica y cultural.',
      },
    ],
  },
  {
    id: 'cubs-origami',
    slug: 'origami',
    name: 'Origami',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'origami.svg',
    description:
      'Explora el arte del origami y aprende a crear figuras impresionantes con solo un trozo de papel. Conviértete en un pequeño artista del origami y descubre la magia de transformar el papel en hermosas obras de arte.',
    keywords: [
      'papel',
      'papiroflexia',
      'doblar papel',
      'figuras de papel',
      'manualidades',
      'grulla',
      'avión de papel',
    ],
    requirements: [
      {
        id: 'historia-del-origami',
        text: 'Aprendo sobre la historia y el origen del origami, y cómo ha evolucionado a lo largo del tiempo.',
      },
      {
        id: 'cinco-pliegues-basicos',
        text: 'Conozco y practico al menos cinco pliegues básicos de origami, como el pliegue de valle, el pliegue de montaña y el pliegue en zigzag.',
      },
      {
        id: 'cinco-figuras-de-origami',
        text: 'Creo al menos cinco figuras diferentes de origami, como un avión, una grulla, una rana, una flor y una caja.',
      },
      {
        id: 'taller-de-origami',
        text: 'Participo en un taller o clase de origami donde aprendo técnicas avanzadas y nuevas figuras.',
      },
      {
        id: 'maestro-de-origami',
        text: 'Investigo y presento sobre un maestro de origami famoso, compartiendo ejemplos de su trabajo.',
      },
      {
        id: 'coleccion-de-figuras',
        text: 'Utilizo papeles de diferentes colores y texturas para crear una colección de figuras de origami, organizándolas en un álbum o exhibición.',
      },
      {
        id: 'ensenar-dos-figuras',
        text: 'Enseño a mis amigos o familia cómo hacer al menos dos figuras de origami, compartiendo lo que he aprendido.',
      },
    ],
  },
  {
    id: 'cubs-pintura',
    slug: 'pintura',
    name: 'Pintura',
    branch: 'CUBS',
    category: 'arts-expression',
    badge: 'pintura.svg',
    description:
      'Descubre el mundo del color y la creatividad a través de la pintura. Conviértete en un pequeño pintor y aprende a expresar tus ideas y emociones en el lienzo, creando obras de arte únicas.',
    keywords: [
      'pintar',
      'colores',
      'pinceles',
      'acuarelas',
      'témperas',
      'cuadros',
      'lienzo',
      'dibujar',
    ],
    requirements: [
      {
        id: 'materiales-de-pintura',
        text: 'Aprendo sobre los diferentes materiales y herramientas de pintura, como pinceles, pinturas acrílicas, acuarelas y lienzos.',
      },
      {
        id: 'cinco-pinturas',
        text: 'Realizo al menos cinco pinturas sobre diferentes temas, como paisajes, retratos, naturaleza muerta y abstracto.',
      },
      {
        id: 'taller-de-pintura',
        text: 'Participo en un taller de pintura o una clase de arte, aprendiendo técnicas básicas de mezcla de colores y pinceladas.',
      },
      {
        id: 'pintor-famoso',
        text: 'Investigo y presento sobre un pintor famoso y su estilo de pintura, compartiendo ejemplos de su trabajo.',
      },
      {
        id: 'visita-a-exposicion',
        text: 'Visito una galería de arte, un museo o una exposición de pintura y comparto lo que aprendí con mi grupo.',
      },
      {
        id: 'pintura-colaborativa',
        text: 'Creo una pintura colaborativa con mis amigos o familia, trabajando juntos en un mismo lienzo.',
      },
      {
        id: 'exhibicion-propia',
        text: 'Organizo una pequeña exhibición de mis pinturas para mi familia, amigos o grupo, recibiendo retroalimentación sobre mi trabajo.',
      },
    ],
  },
];
