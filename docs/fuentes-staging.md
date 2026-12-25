# Radar de fuentes — fase 2, TodoBeca
24/12/2026. Se registraron 18 puntos de partida de instituciones oficiales mediante
búsqueda pública: 8 Argentina, 3 resto de América Latina, 2 Centroamérica, 1 Caribe,
4 internacionales. Son páginas para explorar, NO 18 convocatorias vigentes ni fichas publicables.
Las URLs se encontraron en resultados web públicos; aún no se comprobaron mediante el
transporte HTTPS directo del worker. Un sitio puede redirigir, bloquear bots, usar JavaScript,
tener convocatorias antiguas o requerir PDF. No se fuerza el acceso.

## Componentes
- sources.json: registro explícito de URLs, procedencia, prioridad y tipo (fuente primaria
  o punto de descubrimiento). Una fuente primaria puede anunciar un programa sin abrir
  convocatoria; se necesita la página específica y verificar el texto, condiciones y ciclo.
- source-reader.js: lector de texto HTML/plano; consulta robots.txt de forma conservadora,
  limita tamaño y tiempo, no sigue redirecciones, solo DNS IPv4 público fijado para la conexión,
  usa ETag/Last-Modified si existen y separa línea base, cambio, pausa, error y revisión.
  La comparación textual no es extracción estructurada ni prueba de significado.
- source-cycle.js: almacena snapshots en archivos privados locales, serializa ejecuciones,
  conserva pausa por servidor y devuelve métricas; reviewCandidate cruza la evidencia
  literal con el snapshot de una fuente primaria y con las reglas del motor anterior.
  Incluso con coincidencia literal, el estado máximo es review. No se publican becas.
- Los extractos obtenidos y los datos de candidatas se guardarán en almacenamiento de prueba,
  nunca en este repositorio público. No versionar directorios de snapshots, claves ni datos.
- El lector de HTML es deliberadamente simple: en páginas dinámicas o ambiguas, PDFs,
  redirecciones y políticas robots complejas, corresponde revisión o adaptador especializado.
  No certifica la validez de las afirmaciones ni reemplaza una revisión semántica independiente.

## Prueba
`node --test test/source-reader.test.js test/automation.test.js test/becaUpdate.test.js`
El transporte de las 19 pruebas nuevas es simulado, incluido el bloqueo de DNS privado,
los cambios de contenido, límites, reintentos, evidencia y persistencia.
En un entorno PRIVADO aislado, se puede permitir exclusivamente lectura pública:
`node src/automation/source-cycle.js --dir ./private-source-test --read-public-sources`
El máximo por ejecución es 5 fuentes, cada fuente tiene una ventana de 6 horas y no se
consulta más de una URL por host por pasada. Para cubrir las 18 fuentes en una ventana,
el futuro scheduler debe ejecutar varias pasadas cortas (sin relajar pausas por host),
no una sola pasada cada 6 horas. Una respuesta 429/503 impone el mayor plazo indicado.
No hay cron, despliegue, integración con Apify ni extracción inteligente en este código.
Los cambios en las páginas no equivalen a nuevas becas.

## Próximos pasos
1. Ejecutar la lectura de fuentes en un entorno de staging con HTTPS permitido y sin
   acceso a MongoDB de producción. Comprobar las políticas particulares de cada sitio.
2. Incorporar páginas de detalle por descubrimiento controlado, con fuentes originales
   y reglas para casos de PDF, contenido dinámico y cambios de URL.
3. Conectar un extractor que genere candidatos por campo + citas literales; usar revisión
   semántica independiente para distinguir qué datos realmente demuestran la evidencia.
4. Persistir cola/snapshots en colección de prueba y conectar Dashboard con métricas,
   revisión y posibilidad de pausa. El radar programado en ChatGPT sigue siendo una
   investigación aparte; no está ejecutando este código ni publica en TodoBeca.
5. No tocar main ni producción sin aprobación, respaldo, pruebas integrales y rollback.

## Ampliación con los marcadores aportados por el titular
Se amplió el registro a 36 puntos de partida (13 marcados como primarios y 23 de
descubrimiento), incluyendo 16 sitios identificados de los marcadores, dos que ya
estaban registrados (Campus Argentina Global y CONICET) y dos alternativas oficiales
para China e Italia. No se presume que estas alternativas sean los marcadores exactos.
Hay 11 puntos de partida identificados como Argentina. Los portales comerciales,
catálogos y buscadores son de descubrimiento, aunque también ofrezcan becas propias:
cada convocatoria debe verificarse con el otorgante. En Appily, Niche, Bold.org y
WeMakeScholars comprobar explícitamente nacionalidad/residencia y descartar préstamos.
DAAD y CampusBourses también son catálogos; resolver la convocatoria original.
CampusBourses presenta una página dinámica sin texto legible en la revisión inicial;
no se certifica que el lector HTML actual pueda extraer su contenido.

Pendientes de URL exacta: Hotcourses Latinoamérica (se identificó el portal pero no
la página de becas directa), Becas en China, Becas en Italia y Klaro - Becas en Francia
(se identificó el servicio de ayudas, no el acceso concreto de becas; no iniciar sesión
ni consultar datos particulares). Se mantienen como pendientes, no como URLs inventadas.
La ventana de consultas debe dimensionarse para 36 fuentes; aún no hay scheduler
en el backend. Se actualizó el radar independiente de investigación de ChatGPT para
considerar estos portales por turnos, sin cambiar su frecuencia ni publicar en producción.

Actualización posterior: el titular confirmó las URLs exactas de Hotcourses
Latinoamérica y Campus China; se agregaron al registro (38 puntos de partida).
La consulta de las páginas con el buscador no pudo completarse; queda pendiente
validar su disponibilidad y método de lectura en staging. Campus China se usa
como catálogo de descubrimiento hasta comprobar la convocatoria específica.
Quedan pendientes los marcadores de Becas en Italia y Klaro.

El titular confirmó también Klaro: https://app.klaro.fr/v3/presentation/questions?nom=situation-familiale .
Es un formulario de elegibilidad (situación familiar), no un listado público de
convocatorias. Se registra solo como referencia para revisión manual, fuera de las
38 fuentes del lector. No rellenar preguntas personales, iniciar sesión ni automatizar
el cuestionario. Queda pendiente únicamente el enlace exacto del marcador Becas en Italia.

Actualización: se añadió iApply (https://iapply.org/grants?lang=en), catálogo
orientado a estudiantes de Uzbekistán, con becas italianas y otros destinos.
Se verificó la página pública mediante búsqueda, no el acceso del lector de staging.
Usar como fuente de descubrimiento y comprobar la convocatoria oficial y la
elegibilidad latinoamericana; incluye también entradas históricas. Total: 39 fuentes.
No se presume que sea exclusivamente un portal italiano.

El titular confirmó Universitaly: https://www.universitaly.it/borse-studio/atenei .
Se resolvió su redirección a https://www.universitaly.it/it/borse-studio/atenei y
se añadió esta última al registro para el lector que no sigue redirecciones.
Es un catálogo de becas y ayudas universitarias italianas, no prueba de elegibilidad ni
de vigencia de cada convocatoria. Total actual: 40 fuentes + Klaro en revisión manual.
