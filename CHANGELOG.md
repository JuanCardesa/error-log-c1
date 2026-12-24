# Cambios

Formato inspirado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Cada
versión corresponde a un tag `vX.Y` en `main`; `package.json` lleva el mismo número.

## [2.3] — 2026-12-24

Versión menor: el README se abre con un vídeo de lanzamiento. La aplicación no cambia: no hay
migraciones ni dependencias nuevas.

### Añadido

- **Vídeo de lanzamiento** de 26 segundos, en inglés y en español, que cuenta el problema y la
  solución: los errores que se repiten, el patrón que forman y el que toca estudiar. El README
  lo muestra en el reproductor de GitHub, encima de la demo.
- **Proyecto del vídeo en `video/`** (Remotion y three.js), con su propio `package.json` y
  separado de la aplicación. `video/README.md` explica cómo editarlo, generarlo y publicarlo.
- Copias ligeras de los dos vídeos y sus portadas en `docs/media/`.

### Notas para actualizar desde 2.2

- No hay migración ni ningún paso adicional.

## [2.2] — 2026-12-10

Versión menor: cada sesión es de una sola part, y Errores y Sesiones filtran por ella. No hay
migraciones ni cambia el esquema.

### Añadido

- **Filtro Part en Errores y Sesiones:** cada opción lleva su paper delante («RUOE · Part 3»,
  «Listening · Part 2»), así que la misma part de otro paper no se mezcla. «Sin part» deja
  las sesiones sin formato de examen. Se combina con los demás filtros y vive en la URL
  (`/errores?practica=RUOE&parte=3`): sirve de marcador y se conserva al recargar y al ir
  atrás o adelante. Un valor inválido se ignora.
- **Aviso al importar un test con varias parts en una sesión:** la revisión avisa, sin
  impedir guardar, de un parcial o simulacro sin part y de errores marcados `Part N ·` que
  no son de la part de la sesión: «Divide este test en una sesión por part». Las tandas del
  capturador no avisan.

### Cambiado

- **Una sesión, una part:** la especificación y la guía lo dejan escrito. Un test con
  varias parts se registra como una sesión por part, con la part en la referencia
  (`Test 2 · RUOE Part 3`), para que cada part cuente en la precisión RUOE.
- Las instrucciones para preparar correcciones con IA piden una tanda por part y no
  juntar varias parts en una sesión.

### Notas para actualizar desde 2.1

- No hay migración. Las sesiones que ya mezclan parts siguen como están: búscalas con el
  filtro «Sin part» o por su referencia y divídelas en una sesión por part si quieres que
  cuenten en la precisión RUOE.

## [2.1] — 2026-10-17

Versión menor: llegan Notebook, Writing y la interfaz en inglés y español, y se revisa la
interfaz entera. Las migraciones conservan todos los datos y no se retira nada.

### Añadido

- **Writing:** importa una redacción transcrita con sus anotaciones en JSON (con vista previa
  y unas instrucciones para pedírselo a una IA), léela con los errores marcados sobre el
  texto y anota por fragmento, párrafo o texto entero. La transcripción se puede corregir:
  cada anotación vuelve a anclarse o pasa a «Por colocar», y el texto anterior queda en un
  historial. Las notas por criterio de Cambridge admiten medios puntos, y Writing → Progreso
  abre con el criterio más débil. Cada redacción se exporta en el
  [JSON de Writing](docs/WRITING-JSON.md) y se puede volver a importar.
- **Idioma de la interfaz:** inglés por defecto y español en el menú Más → Idioma, sin recargar la
  página. La preferencia se guarda en una cookie de este navegador. Solo cambian los textos de
  la app: apuntes, errores, reglas, sesiones, JSON, CSV y tarjetas de Anki no se tocan.
- **Notebook:** apuntes Markdown con carpetas de dos niveles, etiquetas, lector con índice,
  búsqueda FTS5, editor con vista previa, autosave y borradores recuperables. Vínculos
  manuales entre errores y apuntes o apartados, importación individual de `.md` y
  exportación de `.md` y ZIP. La demo incluye un cuaderno de ejemplo ficticio.
- **Marcas de estudio:** resaltado y subrayado en cuatro colores, guardados aparte del
  Markdown. El JSON y las copias SQLite los conservan; `.md` y ZIP exportan el texto original.
- **Favoritos de Notebook:** marca apuntes desde el lector, las filas y la búsqueda; el
  directorio los deja a mano y ofrece una vista completa. Viajan en JSON y SQLite.

### Cambiado

- **Revisión visual v3:** navegación en dos grupos, Ritual (Sesiones · Errores · Progreso ·
  Anki) y Biblioteca (Notebook · Writing); Más queda para Exportar y el idioma. Escala de
  tipos, espaciado y capas común; cabeceras de página, filtros, tablas y estados vacíos
  compartidos; Progreso abre con una decisión y fechas en la evolución semanal; filtros de
  Notebook que se aplican al momento; zonas táctiles de 44 px y cabecera en dos filas por
  debajo de 800 px.
- El volcado `dump.json` usa `formatVersion: 4`: incorpora la clave `notebook` con
  carpetas, apuntes, vínculos, anotaciones y favoritos, y `writingAnnotations` con las
  anotaciones de Writing. El manifiesto del ZIP usa `formatVersion: 2`.
- Notebook pasa a la cabecera y el índice vuelve a su columna lateral en escritorio.
- README en inglés, como presentación del producto: qué problema resuelve, cómo funciona,
  la demo de 1:51 y el arranque. El detalle de uso pasa sin recortes a
  [docs/GUIDE.md](docs/GUIDE.md), en español como la interfaz.
- Las migraciones `0008_notebook_core`, `0009_notebook_search`,
  `0010_notebook_annotations` y `0011_notebook_favorites` añaden las tablas, el índice,
  las marcas de estudio y los favoritos. `0012_writing_workspace` reconstruye
  `writing_piece` conservando cada redacción y añade las anotaciones y los recibos de
  importación; `0013` añade el historial de transcripciones.
  Ejecuta `pnpm db:migrate` con la app detenida: antes guarda una copia
  verificada. Si el índice de búsqueda necesita reconstrucción, ejecuta
  `pnpm db:notebook-rebuild`.

### Corregido

- Guardar una transcripción o un formulario de Writing abiertos en otra pestaña ya no pisa
  un cambio más reciente: la app avisa y pide recargar.
- Las anotaciones de párrafo siguen a su párrafo cuando se reordena el texto.
- Salir del editor de Notebook con cambios pide confirmación con el diálogo de la app.

### Seguridad

- Next.js 16.3.8 y `brace-expansion` parcheados por las alertas de Dependabot. La app no usa
  `next/og` ni `next/image`, y funciona en local.

### Notas para actualizar desde 2.0

- No hay migración inversa: conserva la copia SQLite previa para volver atrás.
- Los consumidores del JSON deben aceptar `formatVersion: 4` y las nuevas claves
  `notebook`, incluidas sus `annotations`, y `writingAnnotations`. El ZIP es una exportación portable; importar sus `.md` no reconstruye
  los vínculos con errores. La copia SQLite conserva todos los datos y relaciones.
- Notebook no carga imágenes ni representa HTML, no guarda historial de versiones y
  admite un `.md` por importación. Sigue siendo una app local sin autenticación.

## [2.0] — 2026-09-28

Versión mayor: cambia el modelo de datos (migraciones que reconstruyen tablas), se retiran
funciones y exportaciones, y la interfaz es nueva de arriba abajo.

### Cambios que rompen

- **Migra la base antes de arrancar.** Hay siete migraciones nuevas (`0001` a `0007`), y
  tres de ellas reconstruyen tablas. `pnpm db:migrate` guarda antes una copia verificada y
  no migra si la copia falla.
  No hay migraciones inversas: para volver atrás se restaura esa copia.
- **Retirado:** la comparación práctica/Anki del informe, la medición de segundos por
  error (`secs` queda a `NULL` en los errores nuevos) y la marca manual de tarjeta.
- **Exportaciones:** desaparecen los dos CSV que eran una sola fila de totales, y el
  volcado JSON guarda solo datos, sin resultados recalculables.
- **La herramienta de captura externa ya no forma parte del repositorio**, y con ella sus
  scripts de `package.json`. La app sigue aceptando el mismo JSON de sesión y errores,
  venga de donde venga.

### Añadido

- **Anki con AnkiConnect:** crear tarjetas desde la app, actualizarlas y deshacer el
  vínculo, y sincronizar el historial de repasos. La conversión solo se sella tras
  verificar la tarjeta. La pestaña Anki separa pendientes, convertidas y repasos.
  Exportación Q7 con los repasos y fallos por categoría.
- **Importar una tanda con cabecera:** pegar sesión y errores juntos (hasta 300), revisar la
  cabecera propuesta y los errores, y crear todo en una sola transacción. Si se reintenta
  el guardado, la tanda no se duplica. Si faltan los ítems y aciertos, la revisión los pide
  antes de guardar.
- **Sesiones sin formato de examen** para ejercicios del libro que no siguen una tarea de
  Cambridge: sin Part, cuentan en el informe y en Anki, y quedan fuera de la precisión RUOE.
- **Vista Errores** para buscar en todos los fallos, y búsqueda global con Ctrl/⌘+K.
- **Interfaz v5:** cabecera y paleta de comandos, lista y detalle de sesiones, revisión
  de tandas por filas con contador de pendientes, franja con la recomendación de la semana,
  matriz RUOE con leyenda, y la tabla de errores apilada en tarjetas en pantallas estrechas.
- Búsqueda de texto con índice FTS5 de trigramas.

### Cambiado

- Taxonomía cerrada también en la interfaz: la categoría se elige de la lista.
- Tildes y textos revisados en toda la interfaz y en los mensajes del servidor.
- Aviso de no afiliación en el README.

### Corregido

- Importaciones seguras de reintentar y búsquedas indexadas.
- Accesibilidad: página actual marcada en la navegación, errores de Writing asociados a
  sus campos y tabla de errores que sigue siendo tabla al convertirse en tarjetas.

## [1.2] — 2026-09-16

Importación masiva de correcciones, demo reproducible y copias de seguridad.

## [1.1] — 2026-09-14

CRUD completo, con corrección de filas de error y de sesiones pasadas.

## [1.0] — 2026-09-14

Registro de errores del C1 completo, con motor de decisión, seis consultas, Writing y
exportación.

## [0.5] — 2026-09-14

Writing con las cuatro bandas, Q6 y exportación CSV/JSON.

## [0.4] — 2026-09-14

Informe con la tabla de decisión, RUOE, Anki y Falsas certezas.

## [0.3] — 2026-09-14

Vista Registrar con variantes de rejilla y tarjeta, validación de cabecera y captura por
teclado.

## [0.2] — 2026-09-14

Motor de reglas con guarda de muestra mínima, umbrales de vigilancia y prioridad.

## [0.1] — 2026-09-14

Esquema Drizzle con invariantes, Zod, seed y las seis consultas puras con tests.

[2.0]: https://github.com/JuanCardesa/error-log-c1/compare/v1.2...develop
[1.2]: https://github.com/JuanCardesa/error-log-c1/compare/v1.1...v1.2
[1.1]: https://github.com/JuanCardesa/error-log-c1/compare/v1.0...v1.1
[1.0]: https://github.com/JuanCardesa/error-log-c1/compare/v0.5...v1.0
[0.5]: https://github.com/JuanCardesa/error-log-c1/compare/v0.4...v0.5
[0.4]: https://github.com/JuanCardesa/error-log-c1/compare/v0.3...v0.4
[0.3]: https://github.com/JuanCardesa/error-log-c1/compare/v0.2...v0.3
[0.2]: https://github.com/JuanCardesa/error-log-c1/compare/v0.1...v0.2
[0.1]: https://github.com/JuanCardesa/error-log-c1/releases/tag/v0.1
