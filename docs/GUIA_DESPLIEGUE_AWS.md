# Guía: levantar Radio EPIIS en una cuenta de AWS nueva (≈ 20 minutos)

Todo el servidor se crea con una sola plantilla de CloudFormation: [`deploy/aws/radio-epiis-aws.yaml`](../deploy/aws/radio-epiis-aws.yaml). No hace falta SSH ni comprar dominio.

## Qué crea la plantilla

| Recurso | Para qué |
|---|---|
| EC2 Ubuntu 24.04 (`m7i-flex.large`, 30 GB gp3 cifrado) + IP elástica | Corre Docker Compose: `app` (Astro + Node.js), `db` (MySQL 8.4), `web` (Nginx) y `caddy` (HTTPS) |
| Dominio `IP-CON-GUIONES.sslip.io` | HTTPS con certificado automático de Caddy, sin registrar dominio |
| Grupo de seguridad | Solo 80 y 443 abiertos; **sin SSH** (se administra con Session Manager) |
| Rol IAM de la instancia | CloudWatch Agent y Session Manager sin claves estáticas |
| Grupo de logs `/radio-epiis/https-access` (7 días) | Log de acceso de Caddy |
| Filtros de métricas `RadioEPIIS` | `Peticiones`, `Errores5xx` y `LatenciaSegundos` |
| Panel `RADIO-EPIIS-Observabilidad` | Peticiones, errores 5xx, latencia (promedio y P95) y alarmas |
| Alarmas `RADIO-EPIIS-Errores-5xx` y `RADIO-EPIIS-Servidor-caido` | 3 o más 5xx en 5 min; servidor que falla su comprobación de estado |

## Pasos

1. **Cuenta de AWS.** Créala en https://aws.amazon.com/free (pide tarjeta y verificación por teléfono). Elige el **plan gratuito** (USD 100 de crédito). Arriba a la derecha elige la región **US East (Ohio) us-east-2**.
2. **Clave de Gemini.** En https://aistudio.google.com → *Get API key* → *Create API key*. Cópiala.
3. **Crear la pila.** En la consola busca **CloudFormation** → *Create stack* → *With new resources* → *Upload a template file* → elige `radio-epiis-aws.yaml` → *Next*.
4. **Parámetros.** *Stack name*: `radio-epiis`. Pega la clave de Gemini y elige las contraseñas de `admin@epiis.pe` y `operador@epiis.pe`. La clave de AzuraCast es opcional (déjala vacía si no la van a usar). Lo demás, como viene → *Next* → *Next*.
5. Marca **"I acknowledge that AWS CloudFormation might create IAM resources"** → *Submit*.
6. Espera a que la pila diga **CREATE_COMPLETE** (2–3 min). En la pestaña **Outputs** está `UrlRadio`. El servidor sigue instalándose por dentro: la página abre en **unos 10–15 minutos** (compila la app y obtiene el certificado HTTPS).
7. Abre `UrlRadio`, entra como `admin@epiis.pe` y prueba `/ia`. En `PanelCloudWatch` está el panel con las métricas.

## Si algo falla

- **Ver el avance de la instalación:** EC2 → la instancia `radio-epiis` → *Connect* → *Session Manager* → *Connect*, y luego `sudo tail -f /var/log/radio-epiis-instalacion.log`.
- **Ver la app:** `cd /opt/radio && sudo docker compose -p radio ps` y `sudo docker compose -p radio logs --tail 50 app`.
- **Nunca** usar `docker compose down -v`: borra la base de datos.
- **Al terminar el curso:** CloudFormation → la pila → *Delete* borra todo y deja de consumir crédito.
