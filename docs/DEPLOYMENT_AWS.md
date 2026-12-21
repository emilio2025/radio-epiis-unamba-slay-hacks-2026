# Despliegue de producción en AWS

> **Actualización 2026-12-21.** La EC2 descrita abajo (cuenta original, `radio-epiis-unamba.duckdns.org`) ya no existe. El despliegue vigente se crea con la plantilla de CloudFormation [`deploy/aws/radio-epiis-aws.yaml`](../deploy/aws/radio-epiis-aws.yaml): misma arquitectura (EC2 + Docker Compose + Caddy + MySQL + CloudWatch), dominio `sslip.io`, sin SSH. Pasos en [GUIA_DESPLIEGUE_AWS.md](GUIA_DESPLIEGUE_AWS.md).

## Entorno observado

- Proveedor: AWS.
- Región: `us-east-2` (Ohio).
- Cómputo: EC2 Ubuntu 24.04.5 LTS, tipo `m7i-flex.large`.
- Almacenamiento raíz: 50 GB gp3 cifrado.
- Orquestación: Docker Compose.
- Dominio: `radio-epiis-unamba.duckdns.org`.
- URL pública: https://radio-epiis-unamba.duckdns.org/

## Servicios

- `caddy`: termina TLS y publica 80/443.
- `web`: Nginx interno.
- `app`: Astro + Express + WebSocket, puerto interno 4321/3001 según configuración.
- `db`: MySQL 8.4, red Docker privada, volumen `mysql_data`.

Los puertos de MySQL no se publican en la interfaz de red de EC2. La base de datos observada reportó 1,000 canciones en el endpoint de salud durante la validación.

## IA

El servicio `app` recibe `GEMINI_API_KEY` y `GEMINI_MODEL` desde `.env` mediante Docker Compose. No se deben incluir secretos en este documento ni en Git.

## Observabilidad

CloudWatch Agent se instala en el host EC2 y lee el archivo de acceso de Caddy dentro del volumen de datos. El grupo de logs es `/radio-epiis/https-access`, con retención de siete días. Dashboard: `RADIO-EPIIS-Observabilidad`. Alarma: `RADIO-EPIIS-Errores-5xx`.

## Consideraciones operativas

- No ejecutar `docker compose down -v` en producción.
- No eliminar los volúmenes persistentes.
- Realizar respaldos de MySQL antes de cambios de esquema o despliegues.
- Mantener `.env` con permisos restrictivos y excluido de Git.
- No publicar la clave PEM ni claves de proveedor.
- La instancia única no ofrece alta disponibilidad multi-AZ.
- El acceso SSH global es un riesgo temporal documentado; restringirlo después de la entrega.

Este documento describe el entorno observado; no contiene secretos ni pasos de creación de credenciales.
