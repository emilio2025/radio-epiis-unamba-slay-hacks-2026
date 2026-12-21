# ADR-0002: MySQL relacional en un contenedor privado con volumen persistente

Estado: aceptada · Autor: Jhosep Emilio Paniagua Ferrel · Fecha: 2026-12-06

## Contexto

El sistema guarda una biblioteca de 1000 canciones, parrilla, pautas, pedidos, sesiones, estado del AutoDJ y un registro de emisiones (más de 22 000 filas en la semilla). Los datos son muy relacionales: canción–artista–género, programa–horario–lista, emisión–canción–pauta. El recomendador con IA consulta candidatas y su historial de rotación en cada petición.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| MySQL 8.4 en contenedor con volumen Docker | Relaciones e integridad con claves foráneas; consultas de rotación con JOIN e índices; el equipo ya lo usa; sin costo extra | Una sola instancia: si cae la base, cae la app; respaldos a cargo nuestro |
| Amazon RDS (MySQL administrado) | Respaldos automáticos, multi-AZ posible | Costo mensual fuera del crédito gratuito para el periodo; más configuración de red |
| Base de documentos (MongoDB) o archivos JSON | Esquema flexible | Perderíamos integridad referencial; las consultas de rotación por artista y género serían más complejas |

## Decisión

Elegimos **MySQL 8.4 en un contenedor** con el volumen `mysql_data`, solo en la red interna de Docker (el puerto 3306 no se publica). Pesaron las relaciones del dominio y que no tiene costo adicional dentro de la EC2.

**Si la base de datos falla:** la app devuelve un error controlado en la API y las vistas muestran la pantalla de recuperación; en el navegador, la PWA sigue mostrando las páginas y datos ya consultados desde su caché, y los cambios hechos sin conexión quedan en IndexedDB hasta que vuelve el servicio. El recomendador con IA no se ejecuta sin candidatas de MySQL. Los datos se recuperan del volumen o, en el peor caso, se regeneran con `database/importar.mjs` (semilla fija).

## Consecuencias

\+ Integridad referencial y consultas eficientes para el recomendador.
\+ Costo cero adicional.
− Punto único de falla y respaldos manuales del volumen.
− Los datos de demostración son sintéticos; no representan audiencia real.

## Evidencia

- Esquema: `database/schema.sql` (21 tablas). Semilla: `database/generar_seed.mjs`.
- `/api/salud` reportó MySQL conectado y 1000 canciones en producción ([DEVLOG](../DEVLOG.md), 2026-12-07).
