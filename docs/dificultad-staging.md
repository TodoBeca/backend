# Propuesta de estándar TodoBeca — dificultad v1
La etiqueta actual de 1 a 5 ya existe en la página. Proponemos mantenerla, con un
significado uniforme: dificultad orientativa de obtener una beca para un postulante
que cumple la elegibilidad, NO su probabilidad personal ni el prestigio universitario.

Dimensiones: 50 % competencia, 30 % exigencia académica, 20 % complejidad de solicitud.
- Competencia: cuando existe una relación oficial de adjudicaciones respecto de
  solicitudes elegibles del mismo ciclo, se propone 1 para >=50 %, 2 para 25–<50 %,
  3 para 10–<25 %, 4 para 3–<10 %, 5 para <3 %. Si la fuente confirma financiamiento
  garantizado a todos los elegibles, 1. No calcular con cupos sin denominador,
  definiciones incompatibles o ciclos distintos. Los umbrales son una convención
  inicial de TodoBeca, no una escala científica calibrada ni probabilidad personal.
- Académica: 1 requisitos básicos, 2 admisión estándar del nivel, 3 umbral académico
  o de idioma adicional explícito, 4 excelencia académica exigida, 5 desempeño
  excepcional documentado. No puntuar por el nombre ni ranking de la institución.
- Solicitud: 1 solicitud sencilla, 2 documentación estándar, 3 documentación o pruebas
  adicionales, 4 varios procesos/etapas (p.ej. admisión y beca), 5 preparación intensa
  y varias evaluaciones.
La puntuación es el promedio ponderado redondeado. Cada dimensión requiere evidencia
de fuente autorizada, ciclo y criterio revisado; difficulty.js valida forma, no
verifica semántica ni autentica al revisor. Si falta evidencia de alguna dimensión,
se devuelve un rango provisional, sin nivel final. No confundir número de
beneficios, becas completas, restricciones de nacionalidad, campos false o ausencia
de requisitos publicados con probabilidad de adjudicación.
Los valores antiguos no se sobrescriben: auditar y proponer cambios con motivo y
evidencia; la futura interfaz debe distinguir nivel estimado/provisional y fecha de
verificación. El esquema actual exige un número, por lo que no se habilita carga
automática de este indicador hasta acordar cómo representar los casos sin datos.

Copia histórica de 692 fichas: 1 muy baja, 20 baja, 213 media, 322 alta, 136 muy alta.
La distribución no demuestra por sí misma sesgo ni error. No impone cuotas para
cada categoría. Se necesitan datos de selección reales para calibrar estas
ponderaciones y umbrales; revisar resultados antes de decidir si se adoptan.
9 pruebas nuevas de lógica, 82 acumuladas. No hay despliegue ni escritura.
