import type { Specialty } from '../../specialty.models';

/** Deportes de Lobatos, en el orden del manual. */
export const CUBS_SPORTS: readonly Specialty[] = [
  {
    id: 'cubs-atleta',
    slug: 'atleta',
    name: 'Atleta',
    branch: 'CUBS',
    category: 'sports',
    badge: 'atleta.svg',
    description:
      'Ser un atleta es una aventura emocionante que te permite descubrir tus capacidades físicas, mejorar tu salud y disfrutar del deporte. Al convertirte en atleta, puedes aprender sobre diferentes disciplinas deportivas, desarrollar habilidades de trabajo en equipo y esforzarte por alcanzar tus metas personales.',
    keywords: ['correr', 'saltar', 'carreras', 'ejercicio', 'entrenar', 'competencias', 'pista'],
    requirements: [
      {
        id: 'seguridad-y-juego-limpio',
        text: 'Conozco y practico las normas básicas de seguridad y fair play en los deportes.',
      },
      {
        id: 'dos-disciplinas-deportivas',
        text: 'Elijo al menos dos disciplinas deportivas y aprendo las reglas básicas de cada una.',
      },
      {
        id: 'dos-actividades-o-competencias',
        text: 'Participo en al menos dos actividades o competencias deportivas organizadas por mi manada, escuela o comunidad.',
      },
      {
        id: 'rutina-de-ejercicios',
        text: 'Establezco una rutina de ejercicios físicos que incluya calentamiento, estiramiento y actividades aeróbicas, y la sigo durante al menos un mes.',
      },
      {
        id: 'registro-de-progresos',
        text: 'Registro mis progresos en las disciplinas deportivas elegidas, incluyendo tiempos, distancias o puntos, y los comparto con mi manada.',
      },
      {
        id: 'actividad-fisica-y-salud',
        text: 'Investigo y presento sobre la importancia de la actividad física para la salud y el bienestar.',
      },
    ],
  },
  {
    id: 'cubs-ciclista',
    slug: 'ciclista',
    name: 'Ciclista',
    branch: 'CUBS',
    category: 'sports',
    badge: 'ciclista.svg',
    description:
      'Andar en bicicleta es una forma divertida y saludable de explorar el mundo que te rodea. Como ciclista, puedes disfrutar de la libertad de moverte en dos ruedas, mejorar tu condición física y aprender a cuidar de tu bicicleta.',
    keywords: ['bicicleta', 'bici', 'pedalear', 'casco', 'ruedas', 'paseos', 'carreras'],
    requirements: [
      {
        id: 'seguridad-vial-en-bicicleta',
        text: 'Conozco y practico las normas básicas de seguridad vial al andar en bicicleta, incluyendo el uso del casco y la señalización con las manos.',
        safetyExcerpt: 'el uso del casco',
      },
      {
        id: 'mantenimiento-de-la-bicicleta',
        text: 'Aprendo y demuestro cómo realizar un mantenimiento básico de la bicicleta, incluyendo la revisión de frenos, inflado de llantas y ajuste de la cadena.',
      },
      {
        id: 'dos-paseos-en-bicicleta',
        text: 'Participo en al menos dos paseos en bicicleta organizados por mi manada, escuela o comunidad.',
      },
      {
        id: 'tecnicas-basicas-de-ciclismo',
        text: 'Aprendo y practico técnicas básicas de ciclismo, como el equilibrio, el frenado y el cambio de marchas.',
      },
      {
        id: 'ciclismo-salud-y-ambiente',
        text: 'Investigo y presento sobre la importancia del ciclismo para la salud y el medio ambiente.',
      },
      {
        id: 'limpieza-de-pista-o-sendero',
        text: 'Participo en una actividad de limpieza y mantenimiento de una pista o sendero para bicicletas en mi comunidad.',
      },
      {
        id: 'carrera-amistosa-con-manada',
        text: 'Organizo y participo en una carrera o competencia amistosa de ciclismo con mis compañeros de manada, promoviendo el fair play y la seguridad.',
      },
    ],
  },
  {
    id: 'cubs-defensa-personal',
    slug: 'defensa-personal',
    name: 'Defensa Personal',
    branch: 'CUBS',
    category: 'sports',
    badge: 'defensa-personal.svg',
    description:
      'Los diferentes tipos de artes marciales que existen en el mundo nos pueden ayudar a formar dentro de nosotros diferentes cosas como la disciplina, la constancia, el carácter y otras. Pero lo más importante es que estas no se deben de usar para lastimar a alguien, sino que solo para defendernos en caso de que sea realmente necesario.',
    keywords: [
      'artes marciales',
      'karate',
      'judo',
      'taekwondo',
      'defenderse',
      'cinturón',
      'disciplina',
    ],
    requirements: [
      {
        id: 'tres-artes-marciales',
        text: 'Conozco 3 distintos tipos de artes marciales.',
      },
      {
        id: 'artes-marciales-adecuadas',
        text: 'Sé qué tipo de artes marciales son las más adecuadas para la defensa personal.',
      },
      {
        id: 'caracteristicas-e-historia',
        text: 'Un tipo de arte marcial, conozco sus características e historia.',
      },
      {
        id: 'defensa-ante-tres-ataques',
        text: 'Sé defenderme efectivamente en por lo menos tres tipos de ataque.',
      },
      {
        id: 'actitudes-de-defensa',
        text: 'Conozco e inculco en los demás actitudes de defensa y no de ataque.',
      },
      {
        id: 'solo-en-momentos-de-peligro',
        text: 'Sé que debo utilizar la defensa personal solo en momentos de peligro.',
      },
      {
        id: 'reglas-y-normas-de-seguridad',
        text: 'Conozco las reglas y normas de seguridad del arte que practico para evitar accidentes.',
      },
      {
        id: 'control-de-impulsos',
        text: 'Controlo mis impulsos adecuadamente.',
      },
    ],
  },
  {
    id: 'cubs-deportista',
    slug: 'deportista',
    name: 'Deportista',
    branch: 'CUBS',
    category: 'sports',
    badge: 'deportista.svg',
    description:
      '¿Qué opinas del fútbol, del básquet o del voleibol? Así es, los deportes en equipo son lo mejor del mundo ya que puedes jugarlos junto con tus amigos, familiares, compañeros de curso y divertirte muchísimo con ello.',
    keywords: ['fútbol', 'básquet', 'voleibol', 'pelota', 'equipo', 'cancha', 'partidos', 'jugar'],
    requirements: [
      {
        id: 'beneficios-del-deporte',
        text: 'Sé cuáles son los beneficios de practicar algún deporte.',
      },
      {
        id: 'deporte-de-equipo-habitual',
        text: 'Practico habitualmente un deporte de equipo, conozco sus reglas e historia.',
      },
      {
        id: 'lesiones-mas-comunes',
        text: 'Conozco las lesiones más comunes en el deporte que practico.',
      },
      {
        id: 'drogas-alcohol-y-rendimiento',
        text: 'Sé en qué puede influir la droga, el alcohol y el cigarrillo en el rendimiento de un deportista.',
      },
      {
        id: 'asociaciones-deportivas-locales',
        text: 'Conozco las diferentes asociaciones deportivas de mi ciudad.',
      },
      {
        id: 'buen-espiritu-deportista',
        text: 'Demuestro que tengo un buen espíritu deportista en las diferentes actividades que realizo.',
      },
    ],
  },
  {
    id: 'cubs-ecuestre',
    slug: 'ecuestre',
    name: 'Ecuestre',
    branch: 'CUBS',
    category: 'sports',
    badge: 'ecuestre.svg',
    description:
      'El mundo ecuestre es fascinante y lleno de aventuras. Al aprender sobre equitación y el cuidado de los caballos, puedes desarrollar una conexión especial con estos nobles animales, mejorar tu equilibrio y coordinación, y disfrutar de paseos a caballo.',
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
        id: 'seguridad-cerca-de-caballos',
        text: 'Conozco y practico las normas básicas de seguridad al estar cerca de los caballos y al montar.',
      },
      {
        id: 'cuidado-de-un-caballo',
        text: 'Aprendo y demuestro cómo cuidar de un caballo, incluyendo su alimentación, limpieza y revisión de herraduras.',
      },
      {
        id: 'dos-sesiones-de-equitacion',
        text: 'Participo en al menos dos sesiones de equitación, aprendiendo técnicas básicas de montar y controlar al caballo.',
      },
      {
        id: 'ensillar-y-desensillar',
        text: 'Aprendo y practico cómo ensillar y desensillar un caballo correctamente.',
      },
      {
        id: 'historia-de-la-equitacion',
        text: 'Investigo y presento sobre la historia de la equitación y la importancia de los caballos en diferentes culturas.',
      },
      {
        id: 'limpieza-del-establo',
        text: 'Participo en una actividad de limpieza y mantenimiento de un establo o área donde se cuidan los caballos.',
      },
      {
        id: 'demostracion-ecuestre',
        text: 'Organizo y participo en una demostración ecuestre para mi familia o manada, explicando y mostrando las técnicas y cuidados aprendidos.',
      },
    ],
  },
  {
    id: 'cubs-natacion',
    slug: 'natacion',
    name: 'Natación',
    branch: 'CUBS',
    category: 'sports',
    badge: 'natacion.svg',
    description:
      '¿Alguna vez soñaste con ser un pez? En tu vida cotidiana puedes hacer algo parecido a tu sueño; el nadar, además de ayudar en el desarrollo de tu cuerpo, es algo fantástico.',
    keywords: ['nadar', 'piscina', 'agua', 'bucear', 'flotar', 'zambullirse', 'clavados'],
    requirements: [
      {
        id: 'seguridad-al-nadar',
        text: 'Conozco las reglas de seguridad que se deben tener al nadar o al estar cerca del lugar.',
      },
      {
        id: 'flotar-de-espalda-y-frente',
        text: 'Puedo mantenerme a flote tanto de espalda como de frente.',
      },
      {
        id: 'sumergirse-y-bucear',
        text: 'Puedo sumergirme, bucear y mantener la respiración bajo el agua.',
      },
      {
        id: 'prevencion-de-accidentes',
        text: 'Conozco las reglas para prevenir accidentes.',
      },
      {
        id: 'tres-estilos-reglamentarios',
        text: 'Conozco los diferentes estilos de natación y nado por lo menos en tres estilos reglamentarios.',
      },
      {
        id: 'nadar-25-metros',
        text: 'Nado en cualquier estilo 25 metros sin descanso.',
      },
      {
        id: 'lanzarse-al-agua',
        text: 'Sé lanzarme adecuadamente al agua tanto de cabeza como de pie.',
      },
      {
        id: 'higiene-antes-y-despues',
        text: 'Sé cuáles son las normas de higiene antes y después de nadar.',
      },
      {
        id: 'juegos-en-el-agua',
        text: 'Conozco juegos para divertirme en el agua.',
      },
    ],
  },
];
