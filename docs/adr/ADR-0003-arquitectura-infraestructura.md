# ADR-0003: Qué es decisión de arquitectura y qué de infraestructura; dónde corre cada pieza

Estado: aceptada · Autor: Jhosep Emilio Paniagua Ferrel · Fecha: 2026-12-07

## Contexto

La hackatón y el curso piden una URL pública que funcione sin depender de la laptop del participante y al menos un componente propio en AWS, observable con CloudWatch. La versión académica corría en Railway y usaba AzuraCast en la laptop de la cabina mediante un túnel.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| EC2 con Docker Compose (app, MySQL, Nginx, Caddy) | Control total; el mismo `docker-compose.yml` corre en local y en AWS; dentro del crédito gratuito | Una sola instancia; parches y respaldos a cargo nuestro |
| ECS Fargate + RDS | Administrado y escalable | Más costo y piezas (ALB, task definitions, RDS) para el plazo de la hackatón |
| Seguir solo en Railway | Ya funcionaba | No cumple R2 (componente propio en AWS) ni R3 (CloudWatch) |

## Decisión

**Decisiones de arquitectura** (no dependen del proveedor): monolito modular (ADR-0001), MySQL relacional (ADR-0002), IA llamada solo desde el backend con aprobación humana (ADR-0004), PWA con caché sin conexión.

**Decisiones de infraestructura** (dependen del proveedor y se pueden cambiar):

| Pieza | Dónde corre | Por qué |
|---|---|---|
| App Astro + Node.js (API, WebSocket, AutoDJ, recomendador) | Contenedor `app` en EC2 `us-east-2` | Componente propio en AWS (R2) |
| MySQL 8.4 | Contenedor `db` en la misma EC2, red interna | Sin costo extra, sin puerto público |
| Caddy (TLS) y Nginx (proxy interno) | Contenedores en la EC2 | HTTPS con Let's Encrypt en el dominio DuckDNS |
| CloudWatch Agent | En el host EC2, con rol IAM | Logs, métricas, dashboard y alarma (R3) sin claves estáticas |
| Google Gemini 3.5 Flash-Lite | Servicio externo de Google | El modelo no se aloja; se llama por API |
| AzuraCast y Jamendo | Externos y opcionales | Motor de radio en la cabina y catálogo musical |

**Costo de cambiar:** pasar a ECS Fargate solo cambia la infraestructura: la misma imagen Docker sirve, hay que crear task definitions, un ALB y mover MySQL a RDS (horas, más el costo mensual). Cambiar de proveedor de IA solo toca el módulo del recomendador. Cambiar el estilo arquitectónico (a microservicios) sí sería costoso: hay que separar el estado del AutoDJ y del WebSocket.

## Actualización 2026-12-21: infraestructura como código

La EC2 original dejó de existir junto con su cuenta. Para no depender de pasos manuales, toda la infraestructura (EC2, IP elástica, grupo de seguridad, rol IAM, logs, filtros de métricas, panel y alarmas) se declara en una plantilla de CloudFormation ([`deploy/aws/radio-epiis-aws.yaml`](../../deploy/aws/radio-epiis-aws.yaml)). El dominio pasa de DuckDNS a `sslip.io` (derivado de la IP elástica) y el SSH se reemplaza por Session Manager. Volver a crear el entorno en otra cuenta cuesta un *Create stack*; borrarlo, un *Delete stack*.

## Consecuencias

\+ Producción en AWS con HTTPS y observabilidad, independiente de la laptop.
\+ El mismo `docker-compose.yml` sirve para desarrollo y producción.
− Una sola instancia, sin multi-AZ. SSH abierto a cualquier IP durante el laboratorio (riesgo documentado en ADR-0005).

## Evidencia

- [DEPLOYMENT_AWS.md](../DEPLOYMENT_AWS.md), [C4 de contenedores](../C4-containers.md) y [ADR-0005](ADR-0005-seguridad-observabilidad.md) (dashboard `RADIO-EPIIS-Observabilidad`, alarma `RADIO-EPIIS-Errores-5xx`).
