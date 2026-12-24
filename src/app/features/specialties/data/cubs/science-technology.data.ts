import type { Specialty } from '../../specialty.models';

/** Ciencias y Tecnología de Lobatos, en el orden del manual. */
export const CUBS_SCIENCE_TECHNOLOGY: readonly Specialty[] = [
  {
    id: 'cubs-antropologo',
    slug: 'antropologo',
    name: 'Antropólogo',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'antropologo.svg',
    description:
      'Descubre cómo viven y piensan las personas en diferentes partes del mundo. Aprende sobre las costumbres, tradiciones y formas de vida de otras culturas y desarrolla una comprensión y aprecio por la diversidad humana.',
    keywords: [
      'culturas',
      'costumbres',
      'tradiciones',
      'fiestas',
      'árbol genealógico',
      'otros países',
      'juegos tradicionales',
      'familia',
    ],
    requirements: [
      {
        id: 'tres-culturas-diferentes',
        text: 'Aprendo sobre al menos tres culturas diferentes, incluyendo sus costumbres, vestimentas y formas de vida.',
      },
      {
        id: 'album-de-culturas',
        text: 'Creo un álbum con dibujos y recortes sobre las culturas que he aprendido, mostrando su diversidad y riqueza.',
      },
      {
        id: 'actividad-cultural',
        text: 'Participo en una actividad cultural, como una fiesta, una celebración o un taller, y cuento mi experiencia.',
      },
      {
        id: 'arbol-genealogico-familiar',
        text: 'Investigo la historia y las tradiciones de mi propia familia y creo un árbol genealógico sencillo con detalles sobre mis antepasados.',
      },
      {
        id: 'cartas-con-otro-pais',
        text: 'Intercambio cartas o mensajes con un niño de otro país, aprendiendo sobre su vida y cultura.',
      },
      {
        id: 'proyecto-de-respeto-y-tolerancia',
        text: 'Realizo un pequeño proyecto que promueva el respeto y la tolerancia hacia otras culturas en mi escuela o comunidad.',
      },
      {
        id: 'dos-juegos-tradicionales',
        text: 'Aprendo y juego al menos dos juegos tradicionales de diferentes culturas.',
      },
    ],
  },
  {
    id: 'cubs-astronomo',
    slug: 'astronomo',
    name: 'Astrónomo',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'astronomo.svg',
    description:
      'Descubre los misterios del universo y aprende sobre las estrellas, los planetas y otros cuerpos celestes. Conviértete en un pequeño astrónomo y explora el cielo nocturno, entendiendo la maravilla y la ciencia detrás de lo que ves.',
    keywords: [
      'estrellas',
      'planetas',
      'luna',
      'espacio',
      'telescopio',
      'constelaciones',
      'sistema solar',
      'cielo',
    ],
    requirements: [
      {
        id: 'planetas-del-sistema-solar',
        text: 'Aprendo sobre el sistema solar y los planetas que lo componen, identificando sus características principales.',
      },
      {
        id: 'modelo-del-sistema-solar',
        text: 'Creo un modelo del sistema solar usando materiales reciclados o manualidades.',
      },
      {
        id: 'tres-constelaciones',
        text: 'Aprendo a reconocer al menos tres constelaciones y sus historias.',
      },
      {
        id: 'noche-de-observacion',
        text: 'Participo en una noche de observación de estrellas, usando binoculares o un telescopio para observar el cielo.',
      },
      {
        id: 'investigacion-astronomica',
        text: 'Investigo y presento sobre un planeta, estrella o fenómeno astronómico, compartiendo información interesante con mi grupo.',
      },
      {
        id: 'dibujo-del-cielo-nocturno',
        text: 'Hago un dibujo o pintura del cielo nocturno, incluyendo estrellas, planetas y constelaciones.',
      },
      {
        id: 'visita-a-planetario-u-observatorio',
        text: 'Visito un planetario, observatorio o participo en una actividad astronómica y comparto lo que aprendí con mi grupo.',
      },
    ],
  },
  {
    id: 'cubs-arqueologo',
    slug: 'arqueologo',
    name: 'Arqueólogo',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'arqueologo.svg',
    description:
      'Explora el emocionante mundo de la arqueología y descubre los secretos del pasado. Aprende cómo los arqueólogos encuentran y estudian los restos de antiguas civilizaciones para entender mejor la historia de la humanidad.',
    keywords: [
      'ruinas',
      'pirámides',
      'museo',
      'historia',
      'excavar',
      'objetos antiguos',
      'vasijas',
      'civilizaciones antiguas',
    ],
    requirements: [
      {
        id: 'trabajo-de-los-arqueologos',
        text: 'Aprendo qué es la arqueología y cómo trabajan los arqueólogos para descubrir y estudiar restos antiguos.',
      },
      {
        id: 'maqueta-de-sitio-arqueologico',
        text: 'Creo un dibujo o maqueta de un sitio arqueológico famoso, como las pirámides de Egipto o Machu Picchu.',
      },
      {
        id: 'visita-a-museo-arqueologico',
        text: 'Visito un museo o una exhibición arqueológica y comparto lo que aprendí con mi manada.',
      },
      {
        id: 'civilizacion-antigua',
        text: 'Investigo y presento sobre una civilización antigua, como los mayas, los romanos o los egipcios.',
      },
      {
        id: 'coleccion-de-artefactos',
        text: 'Hago una colección de «artefactos» utilizando materiales reciclados para representar objetos antiguos, como herramientas o vasijas.',
      },
      {
        id: 'tecnologia-en-la-arqueologia',
        text: 'Aprendo sobre el trabajo de los arqueólogos modernos y cómo utilizan la tecnología para hacer descubrimientos.',
      },
    ],
  },
  {
    id: 'cubs-botanico',
    slug: 'botanico',
    name: 'Botánico',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'botanico.svg',
    description:
      'Descubre el maravilloso mundo de las plantas y aprende cómo crecen y se desarrollan. Conviértete en un pequeño botánico y descubre la importancia de las plantas en nuestro planeta.',
    keywords: ['plantas', 'flores', 'semillas', 'hojas', 'árboles', 'jardín', 'vivero', 'herbario'],
    requirements: [
      {
        id: 'partes-de-una-planta',
        text: 'Aprendo sobre las partes de una planta y sus funciones (raíces, tallo, hojas, flores).',
      },
      {
        id: 'semilla-y-diario-de-crecimiento',
        text: 'Planto una semilla y cuido de ella hasta que crezca, manteniendo un diario con dibujos de su crecimiento.',
      },
      {
        id: 'herbario-sencillo',
        text: 'Creo un herbario sencillo con hojas y flores recogidas, identificando cada una con su nombre.',
      },
      {
        id: 'planta-nativa-de-mi-region',
        text: 'Investigo y presento sobre una planta nativa de mi región, incluyendo sus usos y beneficios.',
      },
      {
        id: 'actividad-de-jardineria',
        text: 'Participo en una actividad de jardinería, como plantar flores en mi escuela o comunidad.',
      },
      {
        id: 'visita-a-jardin-botanico',
        text: 'Visito un jardín botánico o un vivero y comparto lo que aprendí con mi grupo.',
      },
      {
        id: 'plantas-y-medio-ambiente',
        text: 'Aprendo sobre la importancia de las plantas para el medio ambiente y cómo ayudan a mantener el aire limpio.',
      },
    ],
  },
  {
    id: 'cubs-carpintero',
    slug: 'carpintero',
    name: 'Carpintero',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'carpintero.svg',
    description:
      'Explora el arte de trabajar la madera y aprende a crear objetos útiles y decorativos. Desarrolla habilidades manuales y creatividad mientras te conviertes en un pequeño carpintero.',
    keywords: [
      'madera',
      'martillo',
      'clavos',
      'serrucho',
      'herramientas',
      'muebles',
      'construir',
      'taller',
    ],
    requirements: [
      {
        id: 'herramientas-basicas',
        text: 'Aprendo sobre las herramientas básicas de carpintería y cómo usarlas de manera segura.',
      },
      {
        id: 'taller-de-carpinteria',
        text: 'Participo en un taller de carpintería, aprendiendo a medir, cortar y ensamblar piezas de madera.',
      },
      {
        id: 'proyecto-simple-de-carpinteria',
        text: 'Creo un proyecto simple de carpintería, como una caja, un estante o un marco de fotos.',
      },
      {
        id: 'tipos-de-madera',
        text: 'Investigo y presento sobre diferentes tipos de madera y sus usos.',
      },
      {
        id: 'reciclaje-de-madera',
        text: 'Participo en una actividad de reciclaje de madera, reutilizando materiales para crear nuevos objetos.',
      },
      {
        id: 'trabajo-de-un-carpintero',
        text: 'Visito un taller de carpintería o hablo con un carpintero y aprendo sobre su trabajo.',
      },
      {
        id: 'importancia-de-la-madera',
        text: 'Aprendo sobre la importancia de la madera en la construcción y en la vida cotidiana.',
      },
    ],
  },
  {
    id: 'cubs-computacion',
    slug: 'computacion',
    name: 'Computación',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'computacion.svg',
    description:
      'Domina el uso y mantenimiento de computadoras, navegando con seguridad por internet y desarrollando habilidades de programación para crear proyectos digitales. Maneja eficazmente tanto el hardware como el software y produce contenido digital variado.',
    keywords: [
      'computadora',
      'programar',
      'internet',
      'teclado',
      'programas',
      'hacer videos',
      'presentaciones',
      'crear juegos',
    ],
    requirements: [
      {
        id: 'partes-de-una-computadora',
        text: 'Conozco las partes fundamentales de una computadora, tanto hardware como software, y su función.',
      },
      {
        id: 'navegacion-segura',
        text: 'Conozco cómo navegar de manera segura por internet, incluyendo la identificación de sitios seguros y la protección de información personal.',
      },
      {
        id: 'programa-o-juego-propio',
        text: 'He creado un pequeño programa o juego usando una plataforma de programación para niños, como Scratch o Tynker, y puedo explicar cómo funciona.',
      },
      {
        id: 'mantenimiento-basico',
        text: 'Conozco los pasos para realizar el mantenimiento básico de una computadora, incluyendo la limpieza del hardware y la actualización del software.',
      },
      {
        id: 'tres-aplicaciones-de-productividad',
        text: 'Manejo adecuadamente tres aplicaciones de productividad, como un procesador de texto, una hoja de cálculo y un programa de presentaciones, y puedo explicar sus usos básicos.',
      },
      {
        id: 'contenido-digital-propio',
        text: 'He diseñado y creado un contenido digital, como un video corto o una presentación multimedia, y puedo compartir cómo lo realicé y qué herramientas utilicé.',
      },
    ],
  },
  {
    id: 'cubs-explorador-digital',
    slug: 'explorador-digital',
    name: 'Explorador Digital',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'explorador-digital.svg',
    description:
      'Sumérgete en el emocionante mundo digital y aprende a navegar por Internet de manera segura y efectiva. Conviértete en un explorador digital y descubre cómo utilizar la tecnología para aprender, crear y comunicarte.',
    keywords: [
      'internet',
      'aplicaciones',
      'celular',
      'computadora',
      'correo electrónico',
      'mensajes',
      'fotos',
      'inventores',
    ],
    requirements: [
      {
        id: 'seguridad-en-linea',
        text: 'Aprendo sobre la importancia de la seguridad en línea y cómo proteger mi información personal mientras uso Internet.',
      },
      {
        id: 'tres-herramientas-digitales',
        text: 'Investigo y presento sobre al menos tres herramientas digitales útiles para el aprendizaje y la creatividad (como aplicaciones educativas, programas de edición de fotos, etc.).',
      },
      {
        id: 'proyecto-digital-simple',
        text: 'Creo un proyecto digital simple, como una presentación, un collage de fotos o un dibujo digital, utilizando una herramienta o aplicación en línea.',
      },
      {
        id: 'actividad-educativa-en-linea',
        text: 'Participo en una actividad en línea educativa, como un juego educativo, un tour virtual o una clase en línea, y comparto lo que aprendí con mi grupo.',
      },
      {
        id: 'correos-y-mensajes-respetuosos',
        text: 'Aprendo a enviar correos electrónicos y mensajes de manera segura y respetuosa.',
      },
      {
        id: 'figura-de-la-tecnologia',
        text: 'Investigo y presento sobre una figura importante en el mundo de la tecnología, como un inventor, científico o emprendedor.',
      },
    ],
  },
  {
    id: 'cubs-gamer',
    slug: 'gamer',
    name: 'Gamer',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'gamer.svg',
    description:
      'Explora el mundo de los videojuegos, aprendiendo a disfrutar de ellos de manera responsable y reflexiva. El gamer descubre cómo los videojuegos pueden ser una herramienta para el aprendizaje y la socialización, manteniendo un equilibrio saludable con otras actividades.',
    keywords: [
      'videojuegos',
      'jugar',
      'consola',
      'celular',
      'computadora',
      'control',
      'juegos en línea',
    ],
    requirements: [
      {
        id: 'generos-de-videojuegos',
        text: 'Investigo y presento las características de diferentes géneros de videojuegos y cómo han evolucionado con el tiempo.',
      },
      {
        id: 'estrategias-de-tres-juegos',
        text: 'Describo las estrategias básicas de tres juegos apropiados para mi edad y reflexiono sobre cómo estos juegos ayudan a desarrollar habilidades.',
      },
      {
        id: 'plan-de-juego-responsable',
        text: 'Elaboro y sigo un plan de juego responsable que incluye límites de tiempo, la selección de juegos adecuados para mi edad y el balance entre jugar y otras actividades como estudiar y hacer deporte.',
      },
      {
        id: 'volumen-apropiado',
        text: 'Puedo mantener un volumen apropiado en los juegos de modo de prestar atención también a mi entorno.',
      },
      {
        id: 'instalar-y-borrar-juegos',
        text: 'Sé instalar juegos y borrar los que ya no uso para optimizar el espacio de mi computador o celular.',
      },
    ],
  },
  {
    id: 'cubs-geologo',
    slug: 'geologo',
    name: 'Geólogo',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'geologo.svg',
    description:
      'Descubre los secretos de la Tierra y aprende sobre las rocas, los minerales y los fósiles. Conviértete en un pequeño geólogo y explora cómo se forman y cambian las características de nuestro planeta.',
    keywords: [
      'rocas',
      'piedras',
      'minerales',
      'fósiles',
      'cristales',
      'montañas',
      'volcanes',
      'cuevas',
    ],
    requirements: [
      {
        id: 'tres-tipos-de-rocas',
        text: 'Aprendo sobre los tres tipos principales de rocas (ígneas, sedimentarias y metamórficas) y sus características.',
      },
      {
        id: 'coleccion-de-rocas-o-minerales',
        text: 'Recolecto y clasifico al menos cinco tipos diferentes de rocas o minerales, creando una pequeña colección con etiquetas descriptivas.',
      },
      {
        id: 'historia-de-un-fosil',
        text: 'Investigo y presento sobre un fósil, explicando cómo se formó y qué nos puede decir sobre la historia de la Tierra.',
      },
      {
        id: 'excursion-o-museo-de-geologia',
        text: 'Participo en una excursión para observar formaciones rocosas o visitar un museo de geología y comparto lo que aprendí con mi grupo.',
      },
      {
        id: 'experimento-de-rocas-sedimentarias',
        text: 'Realizo un experimento sencillo para mostrar cómo se forman las rocas sedimentarias utilizando materiales caseros.',
      },
      {
        id: 'estructura-de-la-tierra',
        text: 'Creo un modelo o dibujo de la estructura interna de la Tierra, mostrando el núcleo, el manto y la corteza.',
      },
      {
        id: 'conservacion-de-recursos-naturales',
        text: 'Aprendo sobre la importancia de la conservación de los recursos naturales y cómo los geólogos contribuyen a la protección del medio ambiente.',
      },
    ],
  },
  {
    id: 'cubs-meteorologo',
    slug: 'meteorologo',
    name: 'Meteorólogo',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'meteorologo.svg',
    description:
      'Descubre cómo los meteorólogos estudian el clima y el tiempo para ayudarnos a entender mejor nuestro entorno. Conviértete en un pequeño meteorólogo y aprende a observar y registrar los cambios en el clima.',
    keywords: [
      'clima',
      'lluvia',
      'nubes',
      'viento',
      'tormentas',
      'temperatura',
      'termómetro',
      'huracanes',
    ],
    requirements: [
      {
        id: 'instrumentos-meteorologicos',
        text: 'Aprendo sobre los diferentes instrumentos que utilizan los meteorólogos para medir el clima, como el termómetro, el anemómetro y el pluviómetro.',
      },
      {
        id: 'construir-un-instrumento',
        text: 'Construyo un instrumento meteorológico simple, como un pluviómetro o una veleta, y lo utilizo para medir las condiciones del tiempo durante una semana.',
      },
      {
        id: 'diario-meteorologico',
        text: 'Mantengo un diario meteorológico durante una semana, registrando diariamente la temperatura, la humedad, el viento y las precipitaciones.',
      },
      {
        id: 'fenomeno-meteorologico-extremo',
        text: 'Investigo y presento sobre un fenómeno meteorológico extremo, como un huracán, un tornado o una tormenta de nieve, explicando cómo se forma y sus efectos.',
      },
      {
        id: 'mapa-meteorologico',
        text: 'Aprendo a leer y comprender un mapa meteorológico básico, identificando frentes, sistemas de alta y baja presión y otros elementos del tiempo.',
      },
    ],
  },
  {
    id: 'cubs-paleontologo',
    slug: 'paleontologo',
    name: 'Paleontólogo',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'paleontologo.svg',
    description:
      'Hace millones de años nuestro planeta era dominado por maravillosos animales y plantas de los que ahora solo quedan restos fósiles. ¿Te animarías a tener un encuentro con estos?',
    keywords: [
      'dinosaurios',
      'fósiles',
      'huesos',
      'prehistoria',
      'excavar',
      'animales extintos',
      'mamuts',
      'museo',
    ],
    requirements: [
      {
        id: 'que-es-la-paleontologia',
        text: 'Sé lo que es la paleontología y cuáles son las funciones que desempeñan los paleontólogos.',
      },
      {
        id: 'eras-de-la-prehistoria',
        text: 'Puedo explicar lo que es la prehistoria y las eras en que esta se divide.',
      },
      {
        id: 'origen-de-la-vida',
        text: 'Sé cómo se inició la vida en el mar y de cómo esta también pudo hacerlo sobre la tierra.',
      },
      {
        id: 'dinosaurios-herbivoros-y-carnivoros',
        text: 'Conozco cinco clases de dinosaurios herbívoros, cinco carnívoros y puedo explicar las características principales que estos tenían.',
      },
      {
        id: 'procesos-de-fosilizacion',
        text: 'Conozco algunos procesos por los cuales un ser vivo quede fosilizado.',
      },
      { id: 'aparicion-de-los-mamiferos', text: 'Sé cuándo aparecieron los animales mamíferos.' },
      {
        id: 'restos-de-tres-animales-fosilizados',
        text: 'Conozco las características de los restos de tres animales fosilizados que son de mucha importancia para los paleontólogos.',
      },
    ],
  },
  {
    id: 'cubs-zoologo',
    slug: 'zoologo',
    name: 'Zoólogo',
    branch: 'CUBS',
    category: 'science-technology',
    badge: 'zoologo.svg',
    description:
      'La Tierra está llena de millones de seres vivos, muchos de estos en grave peligro y que esperan que tú los conozcas para poder ayudarlos.',
    keywords: [
      'animales',
      'mascotas',
      'zoológico',
      'animales salvajes',
      'animales en peligro',
      'proteger animales',
      'fauna',
    ],
    requirements: [
      {
        id: 'que-es-la-zoologia',
        text: 'Sé lo que es la zoología y cuáles son las funciones que desempeñan los zoólogos.',
      },
      {
        id: 'significado-de-extincion-definitiva',
        text: 'Sé lo que significa decir «la extinción definitiva de una especie».',
      },
      {
        id: 'cinco-especies-en-extincion',
        text: 'Conozco las principales características de cinco especies en extinción y el porqué de esto.',
      },
      {
        id: 'tres-animales-desaparecidos',
        text: 'Conozco tres animales que hayan desaparecido del planeta a causa del ser humano.',
      },
      {
        id: 'asociacion-de-defensa-animal',
        text: 'Sé lo que es una Asociación de Defensa de los Derechos de los Animales y me puse en contacto con alguna de estas.',
      },
      {
        id: 'derechos-de-los-animales',
        text: 'Al igual que los humanos, los animales también tienen derechos; conozco algunos de estos.',
      },
      {
        id: 'cuidado-y-respeto-animal',
        text: 'Cuido y respeto a los animales, tratando siempre de protegerlos.',
      },
    ],
  },
];
