---
name: Sistema DSC
description: Interfaz minimalista y legible para dirigentes y administrativos del Distrito Scout Cochabamba
colors:
  dsc-primary: "#009ee2"
  dsc-primary-hover: "#006a9b"
  dsc-dark: "#005a87"
  dsc-navy: "#0b3a5b"
  dsc-soft: "#e8f6fc"
  dsc-secondary: "#fac101"
  dsc-text: "#14243a"
  dsc-muted: "#64748b"
  dsc-background: "#ffffff"
  dsc-surface: "#f8fafc"
  dsc-border: "#d3dde6"
  dsc-success: "#16834a"
  dsc-warning: "#b86a08"
  dsc-danger: "#ba1a1a"
  dsc-default: "#565e74"
  danger-soft: "#fef2f2"
  warning-bg: "#fef3c7"
  warning-ink: "#92400e"
  branch-scouts: "#293d9b"
typography:
  display:
    fontFamily: "Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  headline-mobile:
    fontFamily: "Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  section:
    fontFamily: "Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
  title:
    fontFamily: "Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.5556
  body:
    fontFamily: "Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4286
  label:
    fontFamily: "Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4286
  meta:
    fontFamily: "Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.3333
rounded:
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
components:
  button-primary:
    backgroundColor: "{colors.dsc-primary-hover}"
    textColor: "{colors.dsc-background}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.dsc-dark}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.dsc-primary-hover}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
    height: "40px"
  button-danger:
    backgroundColor: "{colors.dsc-danger}"
    textColor: "{colors.dsc-background}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
    height: "40px"
  text-field:
    backgroundColor: "{colors.dsc-background}"
    textColor: "{colors.dsc-text}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "40px"
  badge-success:
    backgroundColor: "#d0fae5"
    textColor: "#006045"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  card:
    backgroundColor: "{colors.dsc-background}"
    rounded: "{rounded.xl}"
    padding: "20px"
  nav-link:
    textColor: "{colors.dsc-text}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "8px"
  nav-link-active:
    backgroundColor: "{colors.dsc-soft}"
    textColor: "{colors.dsc-dark}"
  dialog:
    backgroundColor: "{colors.dsc-background}"
    textColor: "{colors.dsc-text}"
    rounded: "{rounded.2xl}"
    width: "512px"
---

# Design System: Sistema DSC

## Overview

**Creative North Star: "El Claro"**

Un claro es el espacio abierto donde se ve todo sin esfuerzo. La interfaz busca eso: minimalista, sin saturar ni al dirigente ni al administrativo. La información no se amontona; se presenta clara, legible y en el orden en que hace falta.

El fondo es casi blanco, el contenido vive en superficies blancas con borde fino y el azul del distrito aparece solo donde hay algo que hacer o algo seleccionado. El espacio en blanco y la jerarquía tipográfica separan las ideas antes que las cajas, los colores o las sombras.

Dirigentes desde el móvil y administrativos desde el escritorio usan el mismo sistema. Cambia la disposición, no el lenguaje: la misma tabla se lee como lista de pares etiqueta y valor en pantallas pequeñas.

**Key Characteristics:**

- Fondo claro, superficies blancas y bordes finos.
- Azul para acción y selección; amarillo como acento escaso.
- Una sola familia tipográfica, con jerarquía por tamaño y peso.
- Estados de dominio siempre con texto, nunca solo con color.
- Móvil primero, con una acción principal por paso.

## Colors

Azul y amarillo institucionales sobre neutros fríos y muy claros. La fuente de verdad es el bloque `@theme` de `src/styles.css`, y la familia oficial para código nuevo es `dsc-*`.

### Primary

- **Azul Distrito** (#009ee2, `dsc-primary`): color de marca. Bordes, anillos de foco, íconos y controles marcados. Alcanza 3:1 con blanco, así que no sirve para texto normal.
- **Azul de Lectura** (#006a9b, `dsc-primary-hover`): relleno del botón principal en reposo y texto azul sobre fondo claro (5,9:1 con blanco). Pese a su nombre, no es solo un color de hover.
- **Azul Profundo** (#005a87, `dsc-dark`): hover del botón principal, enlace de navegación activo y encabezados de tabla.
- **Azul Noche** (#0b3a5b, `dsc-navy`): fondo de la portada y texto sobre amarillo (7,2:1).
- **Azul Bruma** (#e8f6fc, `dsc-soft`): fondo de selección, encabezados de tabla y avisos informativos.

### Secondary

- **Amarillo Distrito** (#fac101, `dsc-secondary`): acento de marca. Aparece en la acción principal de la portada y en el filete del motivo en el historial. Lleva siempre texto Azul Noche.

### Ramas

Color oficial de cada rama en el Programa de Jóvenes. Solo identifica a la rama, junto a su emblema y su nombre; nunca marca una acción ni un estado.

- **Lobatos**: Amarillo Distrito (`dsc-secondary`) con emblema y texto Azul Noche.
- **Exploradores** (#293d9b, `branch-scouts`): azul con emblema y texto blancos (9,4:1).

### Neutral

- **Tinta** (#14243a, `dsc-text`): títulos, texto y etiquetas.
- **Pizarra** (#64748b, `dsc-muted`): ayudas, metadatos y texto secundario (4,8:1 con blanco).
- **Borde** (#d3dde6, `dsc-border`): contornos de tarjetas, campos y divisores. Es deliberadamente suave; casillas y opciones sin marcar usan `dsc-muted` para distinguirse.
- **Blanco** (#ffffff, `dsc-background`): tarjetas, campos, encabezado y diálogos.
- **Niebla** (#f8fafc, `dsc-surface`): fondo de página y bloques de resumen.

### Estados

- **Éxito** (#16834a, `dsc-success`): confirmaciones y resultados positivos.
- **Advertencia** (#b86a08, `dsc-warning`): íconos y bordes; llega a 4,1:1 con blanco, insuficiente para texto pequeño. Para texto de aviso, usa `warning-ink` (#92400e) sobre `warning-bg` (#fef3c7).
- **Peligro** (#ba1a1a, `dsc-danger`): errores y acciones destructivas (6,5:1 con blanco). Es legible también sobre `danger-soft` (#fef2f2).
- **Neutro** (#565e74, `dsc-default`): estados sin carga positiva ni negativa.

`danger-soft`, `warning-bg` y `warning-ink` completan los estados: no llevan prefijo `dsc-`, pero son oficiales. Los fondos suaves verdes, ámbar y rojos de las insignias usan la paleta de Tailwind.

### Named Rules

**The Azul de Lectura Rule.** Si el azul lleva texto encima o es texto, es `dsc-primary-hover` o más oscuro. `dsc-primary` queda para bordes, foco, íconos y marcas.

**The Amarillo con Tinta Rule.** Sobre amarillo va Azul Noche, nunca blanco (1,7:1). El amarillo tampoco es color de texto sobre fondo claro.

## Typography

**Display / Body / Label Font:** Segoe UI, con Helvetica Neue y sans-serif como respaldo.

Una familia de sistema, neutra y rápida, que deja el protagonismo al contenido. Montserrat pertenece a las piezas gráficas del distrito y no se usa en la aplicación.

### Hierarchy

- **Display** (700, 3rem, 1.1, -0.025em; 2rem en móvil): portada y registro de asistencia.
- **Headline** (700, 2.25rem, 1.15, -0.025em; 1.5rem y 1.2 en móvil): título único de cada página.
- **Section** (700, 1.25rem): título de una sección apoyada directamente en la página.
- **Title** (700, 1.125rem): título dentro de una tarjeta o un diálogo. Los elementos internos y las tarjetas compartidas usan 1rem.
- **Body** (400, 0.875rem, 1.4286): texto de interfaz y tablas. Los párrafos introductorios usan 1rem con interlineado 1.6 y un ancho máximo de 42rem.
- **Label** (500, 0.875rem): etiquetas de campos, botones y navegación.
- **Meta** (400, 0.75rem): ayudas, fechas e insignias. En encabezados de tabla va en peso 600, mayúsculas y espaciado 0.025em.

Las tablas usan cifras tabulares en todo el sistema.

### Named Rules

**The Día y Fecha Rule.** Toda fecha visible lleva el día de la semana y `dd/mm/yy`, con hora de Bolivia en 24 h: «vie 25/12/26, 21:00». El día va abreviado en tablas y texto corrido, y completo donde la persona decide, como al inscribirse o elegir una sesión («Viernes 25/12/26, 21:00 a 22:30»). El formato sale siempre de `@shared/utils/format-date` o de los pipes `dscDate` y `dscDateTime`; una fecha nunca se corta en dos líneas. Los títulos de mes y la cuadrícula del calendario quedan aparte: la columna ya da el día, y cada celda lo dice completo en su nombre accesible.

**The Un Título Rule.** Cada página tiene un solo título Headline o Display. El resto de la jerarquía se resuelve con Section, Title, peso y espacio.

## Layout

El contenedor general mide como máximo 90rem, con 16px de margen lateral en móvil y 32px desde 768px. Con sesión iniciada, el escritorio añade una barra lateral de 16rem si la persona tiene funcionalidades que mostrar; en móvil esa navegación pasa a un menú bajo el encabezado fijo.

Las páginas de lectura y formularios se estrechan (42rem a 56rem) para mantener líneas cómodas. Las tablas y el calendario usan el ancho disponible.

La escala es de 4px. El espacio indica pertenencia: un título queda siempre más cerca de su contenido que de lo que tiene encima.

| Separación | Valor | Clase |
| --- | --- | --- |
| Entre bloques y secciones de una página | 32px (24px en móvil) | `gap-6 md:gap-8` |
| De un título de sección a su contenido | 12px | `gap-3` |
| De un título a su descripción | 4px | `mt-1` |
| De un título a su contenido, dentro de una tarjeta | 16px | `gap-4` |
| Entre tarjetas de una rejilla y entre partes de una tarjeta | 24px | `gap-6` |
| Entre campos de un formulario | 16 a 20px | `gap-4` o `gap-5` |
| Entre elementos relacionados | 8 a 12px | `gap-2` o `gap-3` |
| Aire vertical de la página | 40px (24px en móvil) | `py-6 md:py-10` |

El corte principal es 768px (`md`); 640px y 1024px afinan filtros y rejillas.

Los botones y selectores miden 44px en móvil y 40px desde `md`. En listas táctiles, menús y cierres de diálogo, el objetivo sube a 44px o 48px.

### Named Rules

**The Título con su Contenido Rule.** Encima de un título de sección hay al menos el doble de espacio que debajo. Si está pegado a lo anterior o a su tabla, está mal.

**The Gap Rule.** El contenedor separa a sus hijos con `flex flex-col gap-*`. No se usa `space-y-*`: su margen se anula en cualquier hijo con `m-0` y los bloques se pegan.

## Elevation & Depth

El sistema tiende a ser plano en reposo. La profundidad sale del contraste entre Niebla y Blanco más un borde fino; la sombra se reserva para lo que flota sobre la página.

**Shadow Vocabulary**

- **Leve** (`0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)`): calendario, tarjetas de sesión y campos de fecha y etiquetas. Uso heredado; no se extiende a superficies nuevas.
- **Media** (`0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)`): formulario de asistencia y tarjeta elevada. También heredado.
- **Flotante** (`0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`): resultados de búsqueda y avisos emergentes.
- **Diálogo** (`0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)`): diálogos y panel de notificaciones.

### Named Rules

**The Plano en Reposo Rule.** Una superficie que forma parte de la página se separa con borde y fondo. Solo lo que se superpone necesita sombra.

## Shapes

Esquinas suaves que crecen con el tamaño del elemento: 6px en enlaces de navegación, 8px en botones y campos, 12px en tarjetas compartidas y avisos, 16px en tablas, diálogos y paneles. La portada usa 24px como excepción. Insignias, avatares e interruptores son completamente redondos.

Los bordes son de 1px. El borde discontinuo señala un espacio por llenar: estados vacíos y zonas para subir archivos.

El logotipo del distrito va completo y con sus colores, sobre fondo claro. Los íconos son de trazo, con extremos redondeados (Lucide o SVG equivalente).

## Components

Antes de crear un control, busca en `src/app/shared/components`. En desarrollo, la ruta `/design-system` muestra los existentes.

### Buttons

Directos y sobrios; un vistazo basta para saber cuál es el principal.

- **Shape:** esquinas de 8px, texto en peso 500 y altura mínima de 28, 32, 40 o 48px.
- **Primary:** Azul de Lectura con texto blanco; hover en Azul Profundo.
- **Outline:** borde Azul Distrito y texto Azul de Lectura; hover celeste muy claro. Es la acción secundaria habitual.
- **Secondary:** amarillo con texto Azul Noche; en contorno y texto, la letra sigue en Azul Noche.
- **Text:** sin borde ni fondo, para acciones de baja prioridad.
- **Danger:** `dsc-danger` con texto blanco.
- **Focus / Disabled / Loading:** anillo de 2px separado 2px; tono pálido sin interacción; giro en lugar del ícono y `aria-busy`.

### Chips

Etiquetas pequeñas para leer estados, no para decorar.

- **Style:** fondo suave, texto oscuro del mismo tono, forma de píldora y 0.75rem en peso 500.
- **State:** `app-status-badge` traduce cada estado de dominio a una etiqueta y un color únicos. Verde cierra bien, ámbar espera algo, rojo rechaza o vence, azul está en curso y gris es neutro.

### Cards / Containers

Superficies tranquilas que agrupan sin pesar.

- **Shape:** 12px en `app-card`; 16px en contenedores de página.
- **Style:** fondo blanco y borde de 1px. Relleno interno de 12, 20 o 24px.
- **Módulo programado:** dos versiones con los mismos textos. `app-module-card` es la minimalista, sin borde, para listas breves (inicio y Secretaría): nombre, líneas, obligatoriedad, fechas, lugar e inscritos. `app-module-detail-card` es la detallada, para el calendario: añade estado y disertantes. Ambas dicen cuántas personas hay inscritas y cuántos cupos quedan; si no hay límite de cupos, no se menciona.
- **State card:** variante teñida para información, éxito o error, con título y siguiente acción.

### Inputs / Fields

Campos claros, con la etiqueta siempre visible encima.

- **Style:** fondo blanco, borde de 1px, esquinas de 8px y alto mínimo de 40px. El selector de fecha, las etiquetas y la búsqueda de personas usan 12px.
- **Focus:** borde Azul Distrito y anillo de 2px al 15–20 %.
- **Success:** borde, ícono y mensaje en `dsc-success`; el azul queda solo para el foco.
- **Error:** borde, etiqueta, ícono y mensaje en rojo; el color nunca va solo.
- **Disabled:** fondo gris claro, texto atenuado y cursor bloqueado.
- **Fecha:** `app-date-picker` muestra «vie 25/12/26», se escribe (`dd/mm/aa`) o se elige en el calendario del botón. Si el texto no es una fecha, se conserva con un error que explica cómo escribirla. No se usa `<input type="date">` suelto: su formato depende del navegador.

### Navigation

Encabezado blanco fijo con borde inferior. El enlace activo del encabezado lleva Azul Profundo y subrayado de 2px; en barra lateral y menú móvil, fondo Azul Bruma. El hover solo subraya, para no confundirse con la selección.

Con sesión, el ícono de persona del encabezado abre el menú personal, que reúne las páginas propias (cuadernillo, historial de rama y módulos y niveles) y, tras un divisor, «Cerrar sesión». Va sin texto, con nombre accesible y un objetivo de 44px. Del encabezado se abre un panel a la vez: notificaciones, menú personal o menú móvil. Escape lo cierra y devuelve el foco a su botón.

Las demás funcionalidades se agrupan en la barra lateral y el menú móvil, en bloques plegables de hasta seis enlaces: Cuadernillos, Módulos y Supervisión. Bloques y enlaces van en orden alfabético. Solo aparece lo que concierne a la persona, por su rol o por su función (Asesor Personal de Formación, Revisor o Disertante); un bloque vacío no se muestra y, sin bloques, no hay barra lateral y el contenido usa todo el ancho.

Lo personal aparece abierto; lo de gestión, plegado. Módulos se abre si la persona solo anota asistencia. El bloque de la página actual se abre solo y la elección de cada persona se recuerda. Un enlace nuevo entra en un bloque existente o, si es de la propia formación, en el menú personal; nunca suelto.

### Dialogs

Panel centrado de 24, 32 o 48rem, esquinas de 16px y fondo oscurecido al 55 %. Encabezado y acciones quedan fijos mientras el contenido se desplaza. En móvil, las acciones se apilan con la principal arriba.

### Data Table

La pieza central para administrativos. En escritorio, encabezado Azul Bruma con texto en mayúsculas pequeñas y filas separadas por líneas finas. En móvil, cada fila se convierte en pares de etiqueta y valor.

### Audit Timeline

Historial vertical con línea de 2px y puntos azules. El valor anterior va tachado, el nuevo sobre Azul Bruma y el motivo junto a un filete amarillo.

### Feedback

Esqueletos para la carga, un estado vacío con ícono, explicación y acción opcional, y avisos emergentes abajo en móvil o abajo a la derecha en escritorio. Las transiciones duran 150 a 300ms y solo comunican cambios de estado. Los esqueletos dejan de animarse con movimiento reducido. Excepción: en Especialidades las insignias se mueven como parches de tela. Se balancean al señalarlas (700ms), viajan de la galería a la ficha (600ms), se cosen con una puntada por requisito marcado (unos 700ms) y desfilan en «¡Sorpréndeme!» (3s, se puede saltar o cancelar). La celebración al marcar todos los requisitos dura 500 y 900ms, una sola vez. Con movimiento reducido, nada de esto se desplaza y el sorteo abre la ficha directamente.

## Do's and Don'ts

### Do:

- **Do** usar la familia `dsc-*` en código nuevo.
- **Do** usar `dsc-primary-hover` (#006a9b) para texto azul y rellenos con texto blanco.
- **Do** destacar una sola acción principal por paso.
- **Do** separar secciones con 32px y acercar cada título a su contenido con 12px.
- **Do** mostrar primero lo necesario para decidir y dejar el detalle a un clic.
- **Do** pintar los estados de dominio con `app-status-badge` y su etiqueta del glosario.
- **Do** diseñar primero en móvil y comprobar que no haya desplazamiento horizontal.
- **Do** mantener visible el foco de teclado en todos los controles.

### Don't:

- **Don't** saturar la pantalla con datos, tarjetas o avisos que no ayudan a la tarea actual.
- **Don't** usar `dsc-primary` (#009ee2) como texto normal ni bajo texto blanco.
- **Don't** poner texto blanco sobre amarillo (#fac101) ni texto amarillo sobre fondo claro.
- **Don't** añadir hexadecimales ni colores `slate-*` o `sky-*` sueltos cuando existe un token.
- **Don't** usar Montserrat en la aplicación.
- **Don't** usar `space-y-*` ni márgenes sueltos para separar bloques.
- **Don't** añadir enlaces sueltos a la barra lateral; cada uno pertenece a un bloque, en orden alfabético.
- **Don't** añadir sombra a una superficie que no flota.
- **Don't** comunicar un estado solo con color.
- **Don't** usar el hover para cambiar el color de un enlace de navegación; oculta la selección.
