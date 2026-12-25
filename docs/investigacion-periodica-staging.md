# Trabajador de investigación periódica (aislado)

El trabajador independiente combina captura de páginas públicas, extracción conservadora de hechos explícitos y ciclo de revisión. No se importa desde la aplicación principal, no necesita secretos y no incluye cliente de base de datos. Las fuentes de descubrimiento se monitorizan, pero no acreditan fichas por sí mismas.

## Operación en un entorno de prueba

Node 22, directorio privado persistente fuera de Git, inventario de solo lectura y vinculaciones revisadas:
```sh
node src/automation/scheduled-research.js --dir /ruta/privada --inventory /ruta/privada/inventario.json --bindings /ruta/privada/bindings.json --once
```
La red está desactivada por defecto. Solo en un entorno donde se permita la lectura de páginas externas, añadir --read-public-sources. Sin --once, el proceso repite cada 30 minutos (configurable con --interval-minutes, entre 15 y 360); cada fuente conserva su intervalo de seis horas y sus pausas HTTP. No sigue redirecciones ni ignora robots.txt. El supervisor del host debe reiniciarlo ante fallas y preservar el directorio privado. No iniciar dos instancias ni eliminar archivos lock durante una ejecución.

Las vinculaciones contienen id, scope (research.scope sobre la ficha), url oficial exacta, anchor (texto literal inequívoco de la página), reviewed: true. La identidad y el ciclo de la ficha deben corresponder a la página. No reutilizar enlaces generales de becas como acreditación de convocatorias específicas. El modo de revisión aún no es un verificador semántico; las responsabilidades de revisión de vínculos y campos son independientes.

El estado scheduled-status.json conserva cola por dominio, revisiones, capturas procesadas y motivos de pendientes. El pipeline mantiene sus evidencias en el checkpoint privado. Ninguno autoriza escrituras.

## Límites de extracción

Los primeros patrones reconocen importes mensuales expresados explícitamente con moneda, duración habitual de estancias, requisito de matrícula doctoral y determinadas expresiones afirmativas de financiación de viaje. No fuerzan una duración mínima/máxima si la fuente solo dice que es habitual; no convierten matrícula doctoral en título obtenido. Las propuestas de requisitos deben integrarse con los requisitos ya existentes, no reemplazarlos. No deducen falsos de silencios ni asignan dificultad definitiva. Los casos no reconocidos requieren investigación semántica, búsqueda adicional o documentación oficial específica.

## Prueba realizada

- Copia histórica: 692 fichas, 667 enlaces HTTPS utilizables en la cola según validación estructural (404 dominios), 23 fichas con host en el registro de fuentes primarias. La clasificación no prueba que los enlaces respondan ni que sean oficiales. Una vinculación concreta incorporada localmente; ninguna publicada.
- Pruebas con transporte simulado: captura, pausa, repetición sin duplicación, reglas de alcance, extracción, zona horaria y falta de evidencia. Total combinado: 98 pruebas superadas.
- No se ejecutó lectura directa de páginas externas desde el servidor en esta sesión: el entorno no dispone de salida pública autorizada. No se desplegó un servicio permanente, no se alteró el administrador ni se agregaron secretos o adaptadores de escritura. El radar programado de ChatGPT sigue siendo independiente.
