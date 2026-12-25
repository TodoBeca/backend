# TodoBeca — piloto de auditoría dentro del backend
Este módulo está preparado en la rama de desarrollo. No es un despliegue ni una conexión
a producción. No cambia API, modelos, credenciales ni ofrece una ruta HTTP nueva.

## Alcance inicial
- Usa la conexión de MongoDB que ya utiliza la aplicación; no abre otra.
- Solo consulta con una agregación: 2 segundos de tiempo máximo en el servidor, sin escritura
  ni uso de disco adicional por la consulta. Devuelve exclusivamente cifras agregadas:
  fechas de vencimiento, fechas ausentes/inválidas, faltantes de duración, imagen,
  inicio de programa, requisitos narrativos y grupos de posible duplicación por título/tipo.
- No exporta fichas, IDs, títulos, direcciones de contacto, ni resultados a terceros.
  Los nombres y tipos se comparan dentro de MongoDB. Los posibles duplicados no se eliminan.
  La normalización de MongoDB puede tratar mayúsculas Unicode de forma diferente de JavaScript;
  la cifra es indicativa, no una identidad confirmada.
- Se deshabilita por defecto; cualquier valor distinto de `TODOBECA_PILOT_MODE=read-only`
  no programa ninguna tarea. Para el piloto, espera 60 segundos tras iniciar la aplicación y
  repite cada seis horas **solo mientras el proceso está vivo**. Si no hay conexión, omite el ciclo.
  No reintenta errores, no bloquea el inicio HTTP y no acumula trabajos pendientes.
- El plan gratuito puede suspender el proceso; esta integración no evita ni intenta eludir
  esa suspensión. No promete periodicidad exacta ni actividad permanente.
- No busca fuentes ni aplica planes de corrección en producción; la investigación periódica
  sigue separada. Ningún registro se modifica, publica o archiva desde este módulo.

## Prueba local
`node --test test/runtime-pilot.test.js` no requiere conexión a MongoDB, y usa un
adaptador simulado. La función `auditSnapshot` permite usar un inventario exportado privado
sin enviarlo a ningún servicio. Ejemplo: cargar el JSON local en Node y ejecutar
`auditSnapshot(rows, '2026-12-25')`. No agregar inventarios ni resultados privados a Git.

## Activación futura
Requiere revisión del código y autorización de despliegue, no basta con una variable:
1. Probar la agregación en MongoDB separado con datos ficticios (ahora se probó su forma
   y los resultados equivalentes sobre copia local; falta esta prueba de integración).
2. Preparar un candidato mínimo basado en la versión activa, que incluya solamente el
   módulo y el punto de inicio, sin mezclar las demás modificaciones de desarrollo.
3. Revisar métricas, salud, configuración, respaldo y restauración del servicio. Confirmar
   que el modo está deshabilitado al desplegar. Acordar ventana de prueba; habilitar solo
   con autorización, observar al menos un ciclo y deshabilitar si se detecta degradación.
4. No modificar informes, datos, ni estructura de MongoDB. El piloto no necesita permisos
   nuevos, y sería preferible una cuenta de solo lectura si se crea un servicio independiente.
5. Evaluar resultados antes de implementar una cola de investigación autónoma y
   una primera escritura controlada. Requiere revisión, comparación de cambios,
   verificación posterior, respaldo y posibilidad de reversión.

No hacer merge de esta rama ni cambiar la configuración del servicio productivo sin aprobación.
