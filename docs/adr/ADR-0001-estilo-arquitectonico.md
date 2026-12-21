# ADR-0001: Monolito modular en un solo proceso Node.js, desplegado con Docker Compose

Estado: aceptada · Autor: Jhosep Emilio Paniagua Ferrel · Fecha: 2026-12-06

## Contexto

Radio EPIIS reúne interfaz (Astro), API REST, WebSocket para el micrófono en vivo, AutoDJ y MySQL. La escala es la de una radio universitaria: decenas de oyentes simultáneos y 2 a 4 operadores de cabina. El equipo es de una a tres personas, el plazo de la hackatón era de menos de una semana y el presupuesto es el crédito gratuito de AWS. La IA (Gemini) debía añadirse sin reescribir el sistema que ya funcionaba.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| Monolito modular (Astro SSR + Express en un proceso, módulos en `src/lib`) | Un solo despliegue, sin latencia entre servicios, el AutoDJ y el WebSocket comparten estado en memoria; ya existía y funcionaba | Escala solo verticalmente; un fallo del proceso afecta a toda la app |
| Microservicios (API, AutoDJ, IA y WebSocket separados) | Escalado y despliegue independientes | Más contenedores, red y observabilidad que mantener para un equipo de 1–3; el estado del AutoDJ tendría que compartirse por la base de datos |
| Sin servidor (Lambda + API Gateway) | Paga por uso, sin servidores | El WebSocket del micrófono y el reloj del AutoDJ necesitan un proceso vivo; arranques en frío durante la transmisión |

## Decisión

Elegimos el **monolito modular**: un proceso Node.js (`server.mjs`) sirve las páginas, la API, los audios y el WebSocket, con módulos separados por responsabilidad (`radio.ts` AutoDJ, `azuracast.ts`, `jamendo.ts`, el recomendador con Gemini). Pesó que el WebSocket y el AutoDJ necesitan estado en memoria compartido, y que con este equipo y plazo un solo despliegue es lo que se puede operar y explicar.

## Consecuencias

\+ Un solo artefacto que construir, desplegar y observar; la IA se añadió como un módulo y un endpoint más.
\+ Sin llamadas de red internas entre servicios.
− Escala solo agrandando la instancia; no hay alta disponibilidad.
− Si el proceso cae, cae toda la app. Docker Compose lo reinicia (`restart: unless-stopped`).

## Evidencia

- Estructura de módulos: [README · Arquitectura](../../README.md#arquitectura) y [C4 de contenedores](../C4-containers.md).
- Despliegue del 2026-12-06 en EC2: [DEVLOG](../DEVLOG.md) y [DEPLOYMENT_AWS.md](../DEPLOYMENT_AWS.md).
