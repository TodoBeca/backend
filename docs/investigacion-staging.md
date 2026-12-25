# Investigación a fondo y completitud — TodoBeca
Fase 3. Módulo de investigación de solo lectura, no habilita publicaciones.

## Funcionamiento
- research.js identifica 34 campos de investigación, incluyendo el esquema actual y
  detalles que aún no existen en él (porcentaje de matrícula, moneda, periodicidad,
  alcance de cobertura, duración académica vs. duración del financiamiento).
- plan(record, ledger, today) genera hasta tres temas (configurable) y tres estrategias
  de consulta por tema: fuente original, sitio institucional y guías/reglamentos.
  La consulta de nivel uno usa el dominio guardado como pista, no como prueba de que
  sea oficial. El año y el programa concreto se incluyen; las fichas vencidas se
  derivan a revisión de la próxima convocatoria.
- audit distingue presencia de datos guardados de evidencia vigente. No confunde
  un booleano false guardado con un campo sin valor ni con una negativa comprobada.
- reconcile permite registrar pending, stored_unverified, estimated, not_informed,
  review, confirmed y conflict. Un hallazgo estimado nunca se confirma automáticamente.
  La revisión de la evidencia exige documento de procedencia primaria cuyo dominio
  haya sido autorizado, coincidencia literal, ámbito de ficha/ciclo, actualidad y
  forma válida del dato. Se necesita además un revisor independiente inyectado que
  compruebe significado y ámbito. El módulo no implementa ni autentica ese revisor;
  los tests usan un revisor ficticio. Un conflicto queda marcado, no se sobrescribe.
  El estado not_informed exige tres niveles de búsqueda y documentos revisados;
  los resultados de búsqueda se suministran desde fuera del módulo. Tras 30 días,
  las confirmaciones y búsquedas negativas se ponen de nuevo en revisión.
- La salida contiene writeAllowed:false y no produce PUT ni altas. Los nuevos detalles
  se conservan como evidencia, no se escriben en campos incompatibles del esquema.

## Prueba con copia de inventario (solo lectura)
Se ejecutó el planificador local contra el inventario histórico de 692 registros al
24/12/2026: 466 no vencidos según su fecha registrada, 208 vencidos, 18 sin fecha
válida. Se observaron 439 duraciones mínimas, 249 máximas, 638 requisitos narrativos
y 327 fechas de inicio de programa sin completar. Generó 45 consultas propuestas
para 5 fichas; no las ejecutó en el servidor. Los datos guardados no se publican
ni se incluyen en Git. Los números son de la copia histórica, no del sitio en vivo.

## Piloto de investigación manual guiada (fuentes públicas)
- MBA Harvard, Boustany: Harvard confirma programa de dos años. La fundación
  indica ayuda de matrícula del 75%, costes de viaje y alojamiento asociados a la
  pasantía, admisión previa, CV y GMAT. En la misma página hay una descripción de
  duración incompatible con el dato del programa; verificar con ambas instituciones
  antes de modificar. El inicio exacto de clase no se deduce de la temporada.
  https://www.hbs.edu/mba
  https://boustany-foundation.org/scholarships/programs/harvard-university-mba-scholarship/
- Doctorado Wellington: duración típica de hasta tres años con posibilidad de
  reducción para estudiantes previamente matriculados; no implica mínimo de tres
  años. Estipendio anual 32.000 dólares neozelandeses y tasas de matrícula nacionales
  conforme condiciones; no convertir a mensualidad sin indicar periodicidad.
  Título previo con distinción académica, referencias y fecha de inicio individual.
  https://www.wgtn.ac.nz/scholarships/current/wellington-doctoral-scholarships
Este piloto se investigó mediante búsqueda web, no ejecutando un proveedor automático
de búsqueda o un revisor semántico del backend. No se modificó el inventario.

## Pruebas
16 nuevas pruebas de planificador y reconciliador con evidencia ficticia; 64 acumuladas
incluidas las anteriores. Ejecutar node --test test/research.test.js test/source-reader.test.js
test/automation.test.js test/becaUpdate.test.js desde la raíz del proyecto.

## Pendiente
Conectar un proveedor autorizado de búsqueda y extracción estructurada con límites
de costes y criterios de fuentes, revisión semántica independiente autenticada,
persistencia privada de evidencia y nuevas propiedades del esquema; pruebas de
integración en base aislada y UI de revisión. No arrancar un servicio ni usar
credenciales productivas. Ningún cron o ruta nueva se activa con estos archivos.
