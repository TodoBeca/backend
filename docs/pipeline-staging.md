# Integración de investigación y control (staging, solo lectura)

El ciclo local combina inventario, planificación de búsqueda, registro de evidencias, estimación de inicio, dificultad y monitoreo de fuentes. No tiene un adaptador de escritura ni credenciales de producción. Los datos privados y los checkpoints se conservan fuera del repositorio.

## Ejecución local (Node 22)

```sh
node src/automation/pipeline.js --dir /ruta/privada --inventory /ruta/privada/inventario.json --today 2026-12-25 --limit 5
node src/automation/preview-server.js --dir /ruta/privada
```

Panel independiente en http://127.0.0.1:8787. Solo GET, sin acceso desde otras máquinas. No es una modificación del Dashboard real. Para incorporar propuestas de investigación, usar opcionalmente --bundle propuestas.json --hosts hosts.json. Los documentos y hallazgos deben corresponder a la identidad y al ciclo de la ficha (research.scope). Las fuentes deben estar autorizadas de forma explícita. Una revisión independiente es necesaria para confirmar un hallazgo; incluso confirmado, no se publica. El módulo programático puede incluir lectura de fuentes públicas con scanSources y enableNetwork explícitos; el CLI no la activa.

## Validación

- Tres ciclos locales sobre una copia histórica de 692 fichas; 15 turnos de planificación, sin modificar la copia ni la base en producción. 466 fichas con cierre no vencido según el dato registrado, 208 vencidas y 18 sin cierre válido.
- 11 propuestas de campos importadas manualmente a partir de dos páginas oficiales: programa general de Turquía y Visiting PhD Fellowship de UNU-WIDER. No se confirmó la vigencia de los importes para la convocatoria específica de 2027. Las propuestas quedaron para revisión; ninguna se publicó.
- 40 fuentes registradas. La lectura de fuentes por el motor se probó con transporte simulado; no se realizó un escaneo directo de la red en la prueba de inventario.
- Incluye 7 pruebas de integración, entre ellas rotación de planes, ámbito y fuente de evidencia, y servidor HTTP de solo lectura. El conjunto local combinado con las pruebas de actualización preexistentes pasó 89 pruebas.

## Pendientes y límites

No hay extracción semántica automática conectada a un proveedor de búsqueda, ni proceso permanente desplegado, ni integración visual con el Dashboard en producción. La revisión de dificultad exige evidencia de competencia, exigencia académica y selección; sin una dimensión no asigna un valor definitivo. Las fechas inferidas se conservan como tentativas, sin sustituir una fecha oficial. Los detalles nuevos de financiación se conservan en el registro de investigación hasta validar un esquema compatible.

Antes de cualquier despliegue o permiso de escritura: entorno aislado, inventario de prueba, control de acceso, respaldo, comprobación de cambios por ID y revisión del plan de habilitación. No guardar estado de investigación privado en Git.
