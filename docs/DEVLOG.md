# DEVLOG — Radio EPIIS con IA · SLAY HACKS 2026

**Autor de las entradas:** Jhosep Emilio Paniagua Ferrel (modalidad declarada en la hackatón: individual).

**Procedencia.** El proyecto de partida es Radio EPIIS, del Grupo 1 (G1 NOOBMASTER) de la UNAMBA, cuyo README acredita a Jhosep Emilio Paniagua Ferrel y Jeancarlos David Barauna Lucana. Esta bitácora registra la adaptación a SLAY HACKS (IA, AWS y observabilidad) y no atribuye todo el código previo a la adaptación. El historial de commits empieza con la importación del 2026-12-06; no se reconstruye un historial anterior inexistente.

---

## A. Ficha

**El problema y para quién.** Las radios universitarias y comunitarias de Apurímac las operan estudiantes y locutores sin formación técnica. Las herramientas de radio de código abierto, como AzuraCast, están pensadas para técnicos. El locutor necesita saber qué suena, qué viene y qué poner al aire sin repetir siempre los mismos artistas ni dejar de lado los pedidos de los oyentes.

**Por qué lo elegimos (evidencia).** Radio EPIIS ya opera como la radio de la Escuela de Ingeniería Informática y Sistemas de la UNAMBA. Hoy el locutor arma la selección musical a mano, y los oyentes envían pedidos y saludos que hay que atender durante el programa.

**Hackatón elegida y por qué.** SLAY HACKS 2026 (cierre 7 dic, 5:00 p. m. hora de Perú): es solo para estudiantes, de tema libre con IA para un problema real, y acepta un sistema existente mejorado con IA.

**Criterios de evaluación y cómo los cumplimos.**

| Criterio | Pts | Cómo lo cumplimos |
|---|---:|---|
| Innovación y creatividad | 30 | Recomendaciones musicales con IA para el locutor, con la decisión final en manos humanas |
| Ejecución técnica y complejidad | 30 | Monolito modular en AWS EC2 con Docker, HTTPS, MySQL, CloudWatch y 20 casos de evaluación de la IA |
| Diseño y experiencia de usuario | 20 | Interfaz de tres niveles, PWA instalable y sin conexión, español y quechua |
| Presentación e impacto | 20 | Demo pública en https://radio-epiis-unamba.duckdns.org y uso responsable de la IA (aprobación manual, sin datos personales) |

**3 escenarios de calidad.**

1. **Rendimiento:** con 50 usuarios a la vez consultando la biblioteca de 1000 canciones, la API responde en menos de 300 ms.
2. **IA:** una recomendación de Gemini responde en menos de 3 s (P95 medido: 1,84 s) y solo devuelve canciones que existen en la biblioteca.
3. **Disponibilidad y observabilidad:** si aparecen más de 3 errores 5xx en 5 minutos, la alarma de CloudWatch pasa a ALARM; si Gemini no responde, la radio sigue al aire con el AutoDJ.

---

## B. Bitácora

### 2026-12-06 · Jhosep Emilio Paniagua Ferrel

**Intentamos:** desplegar el sistema existente en AWS EC2 (us-east-2) con Docker Compose, Astro/Node.js y MySQL 8.4, con dominio DuckDNS y HTTPS.
**Salió mal:** nada bloqueante en el despliegue; se decidió no exponer MySQL ni Nginx y que solo Caddy publique los puertos 80 y 443.
**Decidimos:** una sola EC2 con Docker Compose y MySQL en red interna con volumen persistente. → [ADR-0001](adr/ADR-0001-estilo-arquitectonico.md), [ADR-0002](adr/ADR-0002-datos.md), [ADR-0003](adr/ADR-0003-arquitectura-infraestructura.md)
**Evidencia:** `/api/salud` respondió con MySQL conectado y 1000 canciones · [DEPLOYMENT_AWS.md](DEPLOYMENT_AWS.md)

### 2026-12-06 · Jhosep Emilio Paniagua Ferrel

**Intentamos:** integrar Google Gemini por la Interactions API para recomendar canciones al locutor, con candidatas de MySQL y salida estructurada.
**Salió mal:** `gemini-4-hydrogen` respondió HTTP 503 por alta demanda y `gemini-3.8-flash` agotó el tiempo de espera. Además, el evaluador generado con ayuda de IA tenía un error en el resumen de resultados, que se detectó al revisar los totales a mano.
**Decidimos:** usar `gemini-3.5-flash-lite` (respondió HTTP 200, estado `completed`), validar los IDs devueltos contra las candidatas y exigir la aprobación del locutor antes de encolar. → [ADR-0004](adr/ADR-0004-componente-ia.md)
**Evidencia:** 20 pruebas del recomendador y 4 pruebas de integración aprobadas; el endpoint de IA rechaza con HTTP 401 sin sesión.

### 2026-12-07 · Jhosep Emilio Paniagua Ferrel

**Intentamos:** medir si la IA justifica su costo frente al recomendador sin IA, con 20 casos reales en 5 escenarios.
**Salió mal:** Gemini falló 1 caso (caso 11, Criolla / pedidos: no priorizó el pedido). Se conservó el fallo en lugar de presentar 20/20.
**Decidimos:** mantener Gemini para las recomendaciones y el recomendador determinista como línea base y respaldo. → [ADR-0004](adr/ADR-0004-componente-ia.md)
**Evidencia:** sin IA 15/20 (75 %), con Gemini 19/20 (95 %); latencia media 1,69 s, P95 1,84 s; costo estimado USD 0,037 · [IA_VALIDACION.md](IA_VALIDACION.md) · [gemini-summary.json](evidence/gemini-summary.json)

### 2026-12-07 · Jhosep Emilio Paniagua Ferrel

**Intentamos:** hacer observable el sistema con CloudWatch.
**Salió mal:** la alarma trata los datos faltantes como `notBreaching`, así que no detecta por sí sola una caída total de la instancia; no se indujo una transición a ALARM.
**Decidimos:** CloudWatch Agent en el host con rol IAM de instancia (sin claves estáticas), retención de 7 días y documentar el límite de la alarma. → [ADR-0005](adr/ADR-0005-seguridad-observabilidad.md)
**Evidencia:** dashboard `RADIO-EPIIS-Observabilidad` con solicitudes, errores 5xx y latencia; alarma `RADIO-EPIIS-Errores-5xx` (umbral 3, 300 s) en estado OK; eventos HTTP 200 recuperados.

### 2026-12-16 · Jhosep Emilio Paniagua Ferrel

**Intentamos:** conectar esta versión con AzuraCast, el motor de transmisión que corre en la laptop de la cabina, sin afectar la estación de radio que ya estaba en uso.
**Salió mal:** si las dos versiones controlaran la misma estación, al aplicar la parrilla una borraría las listas de la otra. Además, el `docker-compose.yml` no pasaba al contenedor las variables de AzuraCast y Jamendo.
**Decidimos:** crear en AzuraCast una estación aparte (`radio_epiis_ia`, zona horaria America/Lima) con su propia clave de API, y pasar `AZURACAST_URL`, `AZURACAST_ESTACION`, `AZURACAST_KEY` y `JAMENDO_CLIENT_ID` al servicio `app`.
**Evidencia:** estación creada en el panel de AzuraCast; la configuración de variables queda como paso pendiente en la EC2.

### 2026-12-20 · Jhosep Emilio Paniagua Ferrel

**Intentamos:** dejar el repositorio listo para la entrega del curso AIS86.
**Salió mal:** los ADR no seguían los cuatro temas ni la plantilla del curso, faltaba la licencia y el devlog no tenía las partes A, B y C.
**Decidimos:** copiar el repositorio a la cuenta del autor, reordenar los ADR (estilo, datos, arquitectura e infraestructura, IA y uno complementario de seguridad), agregar la licencia MIT, completar este devlog y marcar con la etiqueta `hackaton-envio` el estado del código al cierre de la hackatón.
**Evidencia:** commits del 2026-12-20 en este repositorio.

### 2026-12-20 · Jhosep Emilio Paniagua Ferrel

**Intentamos:** que toda recomendación aprobada pueda sonar de verdad y que la radio no quede en silencio.
**Salió mal:** Gemini elegía entre las 1000 canciones de MySQL, pero AzuraCast solo tiene las de Jamendo; al aprobar una que no estaba, salía «no está en la biblioteca de AzuraCast». Además, el reproductor de respaldo elegía canciones cuyo archivo ya no existía en el servidor (el disco se borra en cada despliegue) y los oyentes no escuchaban nada; y una ruta inexistente mostraba «Cannot GET» en vez de la vista 404.
**Decidimos:** pasar a Gemini solo candidatas reproducibles (las que están en la biblioteca de AzuraCast cuando está conectado, o las que tienen su archivo en el servidor si no); que el respaldo, la cola y el modo sin conexión descarten audios ausentes; servir la vista 404 propia. → [ADR-0004](adr/ADR-0004-componente-ia.md)
**Evidencia:** `astro build` correcto y las 24 pruebas (`node --test tests/*.test.mjs`) aprobadas después del cambio.

### 2026-12-21 · Jhosep Emilio Paniagua Ferrel

**Intentamos:** preparar la demo de la sustentación sobre el despliegue en AWS.
**Salió mal:** la EC2 de producción ya no existe: la cuenta de AWS donde estaba ya no está disponible y `radio-epiis-unamba.duckdns.org` no carga. Rehacerla a mano (Docker, Caddy, CloudWatch Agent, filtros, panel y alarma) tomaría horas y es fácil olvidar un paso.
**Decidimos:** declarar toda la infraestructura en una plantilla de CloudFormation, con dominio `sslip.io`, sin SSH (Session Manager) y una alarma nueva para la caída del servidor. → [ADR-0003](adr/ADR-0003-arquitectura-infraestructura.md), [ADR-0005](adr/ADR-0005-seguridad-observabilidad.md)
**Evidencia:** `cfn-lint` sin errores sobre `deploy/aws/radio-epiis-aws.yaml`; guía en [GUIA_DESPLIEGUE_AWS.md](GUIA_DESPLIEGUE_AWS.md). El stack `radio-epiis` (us-east-2) llegó a CREATE_COMPLETE en 3 minutos (11:06 → 11:09); la radio responde por HTTPS en https://18-190-13-169.sslip.io y `/escuchar` carga con su título.

### 2026-12-21 · Jhosep Emilio Paniagua Ferrel (prueba en AWS)

**Intentamos:** probar `/ia` en la EC2 recién creada.
**Salió mal:** Gemini respondió `HTTP 503: gemini-3.5-flash-lite is currently experiencing high demand` y la página solo mostraba «No se pudo completar la recomendación».
**Decidimos:** reintentar dos veces ante 503/429 (esperas de 1,5 s y 4 s) y, si aun así falla, mostrar la selección del recomendador por reglas marcada como «Respaldo sin IA». El locutor sigue aprobando cada canción. → [ADR-0004](adr/ADR-0004-componente-ia.md)
**Evidencia:** prueba con un `fetch` simulado: 3 llamadas antes de rendirse; `npm run build` sin errores; commit c31d762.
**Después:** al desplegarlo salió «No hay canciones candidatas»: la consulta leía solo 1000 filas y las ~30 canciones de Jamendo (las únicas con audio en la EC2) quedaban fuera. Subimos el límite (c4a9f8f), relajamos el filtro de 2 h cuando vacía la lista y añadimos una cadena de modelos (3.5 Flash-Lite → 3.1 Flash-Lite → 3.5 Flash).
**Resultado:** a las 11:49 `/ia` en https://18-190-13-169.sslip.io respondió con gemini-3.5-flash-lite en 1489 ms y 8 sugerencias.

### 2026-12-21 · Jhosep Emilio Paniagua Ferrel (pautas sin audio)

**Intentamos:** lanzar las cuñas, el ID y la hora exacta desde la cabina en la EC2.
**Salió mal:** la música bajaba un segundo y volvía sin que sonara nada. El repositorio excluía toda la carpeta `public/audio/`, así que en el servidor no existían `audio/pautas/*.mp3` ni `audio/hora/*.mp3`: el navegador recibía 404 y la pauta terminaba al instante.
**Decidimos:** versionar solo los audios propios de la tanda (17 cuñas y avisos, 28 piezas de la hora exacta, 3,3 MB) y mantener excluido el resto de la carpeta.
**Evidencia:** commit de esta entrada; tras `git pull` y reconstruir, `/audio/pautas/p01.mp3` responde 200.

---

## C. Cierre

**Diagrama final (C4):** [contexto](C4-context.md) y [contenedores](C4-containers.md).

**Qué cambió respecto al plan y por qué.** El plan inicial era una radio académica en Railway que dependía de la laptop de la cabina. Para la hackatón y el curso se movió a AWS EC2 (componente propio en AWS, siempre disponible y observable) y se añadió la IA solo donde los números la justificaron: las recomendaciones al locutor. El AutoDJ quedó determinista.

**Crédito consumido.** IA: la evaluación de 20 casos usó 47 121 tokens de entrada y 9 154 de salida, unos USD 0,037. AWS: una EC2 `m7i-flex.large` con EBS y CloudWatch dentro del crédito disponible; el monto exacto se consulta en AWS Billing y no se registró en este devlog.

**Qué haríamos distinto.** Medir la IA con oyentes reales además del evaluador automático; agregar una alarma de "sin datos" para detectar la caída de la instancia; restringir SSH desde el primer día; registrar el costo de AWS semana a semana.

**Cómo usamos la IA para programar.** Se usaron asistentes de IA para generar código, scripts del evaluador y documentación. Funcionó para acelerar la integración con Gemini y la configuración de Docker y CloudWatch. No funcionó a ciegas: el evaluador generado tenía un error en el resumen, que se detectó revisando los totales, y todo resultado de la IA se verificó contra la app desplegada antes de reportarlo.
