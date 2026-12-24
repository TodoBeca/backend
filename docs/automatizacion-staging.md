# Motor autónomo TodoBeca — fase 1 (candidato)
**Solo simulación.** No desplegar ni conectar a recursos de producción. Los archivos nuevos
no agregan rutas, dependencias, tareas programadas ni cambios de configuración de la aplicación.

## Qué funciona
- Cola persistente en archivo JSON local, revisión por candidato y diario de altas/correcciones.
- Datos conforme a los nombres y tipos del esquema beca-model.js, con lista explícita de campos.
- Validación conservadora de fechas, vigencia, rango de duración, fuente permitida, antigüedad de la evidencia y beneficio.
- Comparación del ID, revisión y valores previos; actualizaciones parciales. Detección conservadora de duplicados exactos o por institución/entidad/tipo; posibles duplicados van a revisión.
- El candidato no rellena campos desconocidos con false. Se excluyen fotos, destacados, contactos y slugs del motor.
- Ingestión idempotente de un mismo candidato, límites por ciclo, revalidación antes de escribir, bloqueo exclusivo y sustitución del estado local por renombrado.
- La cola registra el original y las diferencias en el diario. Restauración transaccional en servidor pendiente.

## Ejecutar las pruebas
Desde la raíz del backend: `node --test test/automation.test.js`.
No requieren MongoDB, navegador, red, API externa, credenciales ni dependencias nuevas.
El worker no se ejecuta al iniciar el backend. Prueba manual:
`node src/automation/worker.js --dir ./staging-demo --today 2026-12-24 --limit 5`.
Opcionalmente agregar `--input <archivo JSON ficticio>` con un array de candidatos.
No agregar los archivos de estado a Git (pueden contener datos de los candidatos).
El estado de simulación usa IDs DEMO-* y solo el dominio uni.example.test.
Si se interrumpe dejando un archivo simulation.lock, comprobar primero que no hay ningún
worker activo antes de eliminar solo ese bloqueo del directorio ficticio.

## Contrato de candidato
Alta: action=create, fields (rutas reales planas), evidence (misma ruta con url HTTPS,
checkedOn ISO YYYY-MM-DD, excerpt). Actualización: action=update, id, expectedRevision,
before (valores anteriores de todas las rutas), fields, evidence. Los ejemplos en los tests
son completamente ficticios y nunca deben importarse como becas reales.
La evidencia se comprueba de forma estructural, no se consulta la fuente ni se certifica su
significado. No hay extractor en esta fase. Un modelo generativo no puede aprobar sus
propias afirmaciones sin comprobación independiente.

## Integración siguiente (sin tocar main)
1. Crear staging privado (base MongoDB independiente, credenciales exclusivas, almacenamiento
   de imágenes/correo/IA separados o simulados); negar conexión al host/base productivos
   mediante permisos de red y de cuenta, no únicamente una bandera de entorno.
2. Adaptador de fuentes: registro de dominios oficiales y URLs aprobadas; descarga limitada
   con límites, caché, tiempos de espera y respeto a reglas de cada fuente. Evitar SSRF,
   redirecciones no autorizadas y datos de terceros no necesarios. Consumir resultados de
   fuentes primarias; Apify opcional con autorización y límite de coste.
3. Extracción de candidatos en formato estructurado; cotejar evidencia de cada campo con
   fuente original, distinguiendo admisión de beca, elegibilidad, cobertura parcial y total;
   separar datos desconocidos de falsos. No inferir fechas o plazos.
4. Persistir en colecciones aisladas de staging: sources, candidates, runs y changeLog;
   definir claves únicas por convocatoria/ciclo/programa, conciliación de coincidencias
   ambiguas, lease de job, revisión de ficha, transacción entre escritura y diario e
   idempotencia de reintentos. El archivado de vencidas debe ser reversible.
5. Integrar interfaz de revisión y métricas de ejecución en Dashboard, con autorizaciones
   de admin verificadas. Probar permisos, rollback, reinicios y concurrencia con Mongo real.
6. Recién con aprobación expresa, respaldo comprobado y QA, habilitar producción con permisos
   mínimos, límite inicial de altas/correcciones, alertas de errores, interruptor de pausa
   y rollback. Nunca publicar casos ambiguos. No activar cron ni migraciones en main antes.
