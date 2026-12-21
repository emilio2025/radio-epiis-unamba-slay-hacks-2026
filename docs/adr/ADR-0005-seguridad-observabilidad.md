# ADR-0005: Seguridad y observabilidad (complementario)

- Estado: Aceptada e implementada con riesgos documentados.
- Fecha de actualización: 2026-12-07.

## Contexto

La radio se expone a Internet y necesita HTTPS, gestión segura de secretos, autenticación de operadores y evidencia operativa.

## Decisión

- Caddy termina TLS con certificado Let's Encrypt.
- Nginx y MySQL permanecen en la red Docker interna; Caddy publica los puertos 80 y 443.
- Los secretos de aplicación permanecen en `.env`, excluido de Git.
- Las sesiones se guardan en MySQL; la cookie `sid` usa `httpOnly`, `sameSite: lax` y duración de siete días.
- El middleware valida la sesión y devuelve HTTP 401 para APIs privadas sin sesión.
- EC2 utiliza un rol IAM de instancia para que CloudWatch Agent publique registros sin claves AWS estáticas.
- CloudWatch Agent recoge el log de acceso de Caddy en `/radio-epiis/https-access`, con retención de siete días.
- Se configuraron métricas de solicitudes, errores 5xx y latencia, dashboard `RADIO-EPIIS-Observabilidad` y alarma `RADIO-EPIIS-Errores-5xx` con umbral 3 y período de 300 segundos.

## Evidencia operativa

- CloudWatch Agent `1.300075.0b2061`: estado `running`, configuración `configured`.
- Grupo de logs: `/radio-epiis/https-access`.
- Stream: `i-02cd73cd1ada4c9be/caddy`.
- Se recuperaron eventos de acceso con HTTP 200 mediante `filter-log-events`.
- Las muestras de métricas compartidas mostraron cero errores 5xx y valores de latencia.
- La alarma se observó en estado `OK`, con `TreatMissingData=notBreaching`.

## Riesgos y límites

- El grupo de seguridad de EC2 permite SSH (puerto 22) desde `0.0.0.0/0`, solicitado expresamente para el laboratorio. Es un riesgo aceptado temporalmente y debe restringirse a IPs de administración o sustituirse por un acceso administrado después de la entrega.
- La alarma trata datos faltantes como `notBreaching`; por sí sola no detecta una caída completa de EC2 ni ausencia de tráfico.
- Una sola instancia EC2 no constituye alta disponibilidad multi-AZ.
- La retención de logs es de siete días; descargar evidencias necesarias para la entrega antes de su expiración.
- El endpoint `/api/azuracast/dj` queda protegido por sesión a través del middleware; la ruta no está en la lista de APIs públicas. El middleware permite el acceso a cualquier usuario autenticado, por lo que el alcance de rol para Web DJ debe revisarse si se requiere limitarlo a operador/administrador.

## Consecuencias

- HTTPS permite las funciones del navegador que requieren contexto seguro.
- La gestión de secretos evita incluir claves de Gemini, AzuraCast o base de datos en Git.
- CloudWatch aporta evidencia operativa de solicitudes, errores y latencia.
- La exposición SSH global y la política de datos faltantes deben considerarse al explicar las limitaciones de seguridad y observabilidad.

## Actualización 2026-12-21

En el despliegue con CloudFormation el grupo de seguridad ya no abre el puerto 22: la administración se hace con AWS Systems Manager Session Manager. Se agregó la alarma `RADIO-EPIIS-Servidor-caido` (comprobación de estado de EC2, datos faltantes tratados como incumplimiento), que cubre el límite señalado arriba: la alarma de 5xx no detecta una caída total. Las claves (Gemini, contraseñas) se pasan como parámetros `NoEcho` y quedan en `/opt/radio/.env` con permisos 600; siguen visibles en los datos de usuario de la instancia para quien tenga permisos de lectura de EC2 en la cuenta.
