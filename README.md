# Sistema de Control y Operación Radial · Radio EPIIS

**Presentación SLAY HACKS 2026:** Jhosep Emilio Paniagua Ferrel · participación individual.

**Origen académico:** Grupo 1 (G1 NOOBMASTER) · Interacción Humano Computador · UNAMBA.

**Créditos consignados en el README del proyecto académico original:** Jhosep Emilio Paniagua Ferrel · Jeancarlos David Barauna Lucana. Estos créditos se conservan como referencia del origen del proyecto y no se modifican por la modalidad individual de esta presentación.

Sistema web completo de una radio: AutoDJ real, biblioteca de 1000 canciones en MySQL, parrilla, pedidos de oyentes y estadísticas. Interfaz de tres niveles (básico, intermedio y avanzado) con el diseño «V8» del prototipo en Figma. Instalable como app (PWA) y funciona sin conexión.

## Proyecto final · AIS86 Arquitectura de Software (UNAMBA, 2026-II)

Esta sección reúne lo que pide el curso. Repositorio de entrega: https://github.com/emilio2025/radio-epiis-unamba-slay-hacks-2026 (copia del repositorio de trabajo [222174-Johan/radio-epiis-unamba-slay-hacks-2026](https://github.com/222174-Johan/radio-epiis-unamba-slay-hacks-2026)).

- **Hackatón elegida:** SLAY HACKS 2026 (solo estudiantes, IA para un problema real; cierre el 7 de diciembre a las 5:00 p. m. hora de Perú).
- **Envío en Devpost:** aún no enviado. Cierre de SLAY HACKS 2026: 25 de diciembre de 2026, 17:00 (hora de Lima). El enlace (devpost.com/software/…) se agregará aquí al enviarlo.
- **Código enviado a la hackatón:** rama [`hackaton-envio`](../../tree/hackaton-envio), commit `4a6d13c` (estado del código al cierre; las mejoras posteriores son solo para el curso). La etiqueta se crea con `git tag hackaton-envio 4a6d13c && git push --tags`.
- **Licencia:** [MIT](LICENSE) para el código; audios e imágenes según [atribuciones](docs/LICENCIAS_Y_ATRIBUCIONES.md).

| # | Requisito del curso | Evidencia en este repositorio |
|---|---|---|
| R1 | Funciona y es público | App: https://18-190-13-169.sslip.io · Escucha: https://18-190-13-169.sslip.io/escuchar · Módulo de IA: https://18-190-13-169.sslip.io/ia · Repositorio público con [LICENSE](LICENSE) |
| R2 | Componente propio en AWS | App Astro + Node.js (API, WebSocket, AutoDJ y recomendador con IA) en contenedor sobre EC2 `us-east-2` con Docker Compose, declarada en CloudFormation ([`deploy/aws/radio-epiis-aws.yaml`](deploy/aws/radio-epiis-aws.yaml), [guía](docs/GUIA_DESPLIEGUE_AWS.md)) · [DEPLOYMENT_AWS.md](docs/DEPLOYMENT_AWS.md) · [ADR-0003](docs/adr/ADR-0003-arquitectura-infraestructura.md) |
| R3 | Observable | Dashboard de CloudWatch `RADIO-EPIIS-Observabilidad` (solicitudes, errores 5xx y latencia) y alarma `RADIO-EPIIS-Errores-5xx` · [ADR-0005](docs/adr/ADR-0005-seguridad-observabilidad.md) |
| R4 | IA justificada con números | 20 casos: sin IA 15/20 (75 %) vs. Gemini 3.5 Flash-Lite 19/20 (95 %); latencia media 1,69 s; costo USD 0,037 · [ADR-0004](docs/adr/ADR-0004-componente-ia.md) · [IA_VALIDACION.md](docs/IA_VALIDACION.md) · [evidencia JSON](docs/evidence/gemini-summary.json) |
| R5 | Documentado | [docs/DEVLOG.md](docs/DEVLOG.md) (ficha, bitácora y cierre) · [docs/adr/](docs/adr/) con 4 ADR obligatorios + 1 complementario · C4 de [contexto](docs/C4-context.md) y de [contenedores](docs/C4-containers.md) |
| R6 | Aporte de cada integrante | Presentación individual en la hackatón: según el curso, R6 se reemplaza por el historial de commits |

**ADR del curso**

| ADR | Pregunta | Archivo |
|---|---|---|
| ADR-0001 · Estilo arquitectónico | ¿Monolito modular, servicios o sin servidor? | [ADR-0001-estilo-arquitectonico.md](docs/adr/ADR-0001-estilo-arquitectonico.md) |
| ADR-0002 · Datos | ¿Dónde se guardan y qué pasa si la base falla? | [ADR-0002-datos.md](docs/adr/ADR-0002-datos.md) |
| ADR-0003 · Arquitectura e infraestructura | ¿Dónde corre cada pieza y qué costaría cambiarlo? | [ADR-0003-arquitectura-infraestructura.md](docs/adr/ADR-0003-arquitectura-infraestructura.md) |
| ADR-0004 · Componente de IA | ¿IA en qué funciones, qué modelo, cuánto cuesta, qué pasa si se equivoca? | [ADR-0004-componente-ia.md](docs/adr/ADR-0004-componente-ia.md) |
| ADR-0005 · Seguridad y observabilidad (complementario) | ¿Cómo se protege y se observa en producción? | [ADR-0005-seguridad-observabilidad.md](docs/adr/ADR-0005-seguridad-observabilidad.md) |

## Presentación en SLAY HACKS 2026

- **Participante de esta entrega:** Jhosep Emilio Paniagua Ferrel.
- **Modalidad declarada:** individual.
- **Proyecto de origen:** Radio EPIIS, desarrollado en el contexto académico del Grupo 1 (G1 NOOBMASTER), curso de Interacción Humano Computador, UNAMBA. Se conservan los créditos que figuran en el README original.
- **Aplicación publicada:** https://18-190-13-169.sslip.io/
- **Experiencia de escucha:** https://18-190-13-169.sslip.io/escuchar
- **Módulo de IA:** https://18-190-13-169.sslip.io/ia

### Integración de IA generativa

Radio EPIIS incorpora Google Gemini 3.5 Flash-Lite mediante la Interactions API. El backend obtiene canciones candidatas desde MySQL, envía metadatos musicales y contadores agregados al modelo, valida los identificadores devueltos y presenta las recomendaciones al locutor. La incorporación a la cola del AutoDJ requiere aprobación manual; Gemini no modifica la cola por sí solo.

La clave `GEMINI_API_KEY` se configura en el entorno del servidor y no debe publicarse ni exponerse en el navegador. La solicitud utiliza salida estructurada y `store: false`. Esta opción no sustituye la revisión de las políticas de tratamiento de datos del proveedor.

### Evaluación comparativa registrada

Se ejecutaron 20 escenarios reales contra Gemini y se compararon con el recomendador determinista usando el conjunto de evaluación del proyecto:

| Indicador del evaluador | Línea base sin IA | Gemini 3.5 Flash-Lite |
|---|---:|---:|
| Casos aprobados | 15/20 | 19/20 |
| Casos fallidos | 5/20 | 1/20 |
| Cumplimiento operativo | 75 % | 95 % |
| Latencia media | 1.209 ms | 1,688.219 ms |
| Latencia P95 | 1.604 ms | 1,837.74 ms |
| Promedio de artistas distintos | 7.25 | 7.68 |
| Tokens de entrada reportados | 0 | 47,121 |
| Tokens de salida reportados | 0 | 9,154 |
| Costo API estimado reportado | USD 0 | USD 0.0370213 |

El resultado representa **cumplimiento de los criterios operativos definidos por el evaluador**, no una medida universal de calidad musical ni una evaluación de preferencia humana. El costo se estimó con datos disponibles para 19 casos; un caso no tuvo costo disponible. Los datos de la base de demostración son sintéticos y no representan audiencia real.

Desglose de aprobaciones por escenario:

| Escenario | Línea base | Gemini |
|---|---:|---:|
| Diversidad de artistas | 1/4 | 4/4 |
| Baja rotación | 4/4 | 4/4 |
| Prioridad de pedidos | 4/4 | 3/4 |
| Secuencia musical | 2/4 | 4/4 |
| Evitar artistas recientes | 4/4 | 4/4 |
| **Total** | **15/20** | **19/20** |

Se conserva el caso fallido de Gemini (caso 11, Criolla / pedidos); no se elimina ni se presenta el resultado como 20/20. La métrica de casos discriminantes usa denominadores distintos en la salida del evaluador (16 para la línea base y 15 para Gemini), por lo que no debe compararse como si ambos conjuntos fueran idénticos.

El detalle metodológico y los resultados se documentan en [`docs/IA_VALIDACION.md`](docs/IA_VALIDACION.md).

### Despliegue y observabilidad AWS

La instancia de producción se ejecuta en AWS EC2, región `us-east-2`, Ubuntu 24.04.5 y Docker Compose. Caddy termina HTTPS; Nginx y MySQL permanecen en la red interna de Docker. MySQL utiliza un volumen persistente.

Se configuró Amazon CloudWatch Agent en la EC2, el grupo de logs `/radio-epiis/https-access` con retención de siete días, métricas de solicitudes, errores 5xx y latencia, un dashboard `RADIO-EPIIS-Observabilidad` y la alarma `RADIO-EPIIS-Errores-5xx` (umbral 3, período 300 segundos). En las verificaciones compartidas se recuperaron eventos de acceso con HTTP 200 y no se observaron errores 5xx en los puntos mostrados.

La alarma trata datos faltantes como `notBreaching`; por tanto, no debe interpretarse como detector de caída de la instancia cuando deja de emitir métricas. La exposición SSH desde cualquier IP fue solicitada expresamente para el laboratorio y queda como riesgo que debe restringirse después de la entrega.

Consulta [`docs/DEPLOYMENT_AWS.md`](docs/DEPLOYMENT_AWS.md), [`docs/SECURITY_RELEASE_CHECKLIST.md`](docs/SECURITY_RELEASE_CHECKLIST.md) y [`docs/LICENCIAS_Y_ATRIBUCIONES.md`](docs/LICENCIAS_Y_ATRIBUCIONES.md).


## Tecnologías

| Herramienta | Versión |
|---|---|
| Astro | 6 |
| Tailwind CSS | 4 (plugin de Vite, sin `tailwind.config.js`) |
| Node.js | 24 |
| Flowbite | 4 (ventanas modales y menús) |
| MySQL | 8 · base `g1_radio` |

## Puertos

| Servicio | Puerto | Dirección |
|---|---|---|
| Frontend (Astro + PWA) | **4321** | http://localhost:4321 |
| Backend (API REST Node.js) | **3001** | http://localhost:3001/api/salud |
| MySQL | **3306** | base `g1_radio` |

El navegador solo usa el 4321; las llamadas a `/api/*` se reenvían al backend del 3001 (proxy inverso en `server.mjs`).
Los puertos se cambian en `.env` (`PORT`, `API_PORT`, `DB_PORT`).

## Cómo instalarlo (Windows)

Requisitos: **Node.js 24** y **MySQL 8** (MySQL Installer, XAMPP o Laragon) encendido.

1. Doble clic en **`instalar.bat`**. La primera vez abre el archivo `.env`: escribe la contraseña de tu MySQL en `DB_PASSWORD`, guarda y cierra.
   El instalador hace `npm install`, crea la base `g1_radio` con **1000 canciones** y datos de 30 días, y construye la app.
2. Doble clic en **`iniciar.bat`** → se abre http://localhost:4321

Usuarios de prueba:

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@epiis.pe | Contraseña configurada en .env |
| Operador | operador@epiis.pe | Contraseña configurada en .env |

Página pública para oyentes (sin cuenta): http://localhost:4321/escuchar

### Por consola (cualquier sistema)

```bash
Crea `.env` localmente con las variables requeridas por `docker-compose.yml` y el código de configuración. En Linux/EC2, `deploy/preparar-env.sh` genera credenciales locales iniciales si `.env` todavía no existe. Completa las variables de proveedores que vayas a utilizar (por ejemplo, `GEMINI_API_KEY` y `GEMINI_MODEL`) sin compartirlas ni subirlas a Git.
npm install
npm run db:instalar       # crea la base y carga los datos (o importa database/g1_radio.sql en phpMyAdmin)
npm run build
npm start                 # http://localhost:4321
```

### Despliegue en Railway

El archivo `railway.json` ya trae el comando de inicio (`npm run start:railway`: instala la base si está vacía y arranca)
y el chequeo de salud `/api/salud`. En el servicio de la app hay que agregar la variable `MYSQL_URL = ${{MySQL.MYSQL_URL}}`.

## Arquitectura

- **Frontend**: Astro 6 (SSR) + Tailwind CSS 4 + Flowbite. Islas de script por página en `src/scripts/`.
- **Backend / API REST**: endpoints en `src/pages/api/` (Node.js 24), servidos por `server.mjs` en el puerto 3001 (Express + gzip); el frontend en el 4321 los reenvía.
- **Base de datos**: MySQL 8, base `g1_radio` (`database/schema.sql`, 21 tablas). Datos generados por `database/generar_seed.mjs`.
- **En vivo (WebSocket `/api/vivo`, backend 3001)**: «Hablar al aire» abre el micrófono real, envía la voz (PCM 16 kHz, trozos de 100 ms) y el backend la reenvía al instante a todos los oyentes; la música baja mientras se habla. Solo un usuario con sesión puede transmitir.
- **Pautas con audio**: 16 cuñas y avisos, el ID de la emisora y la hora exacta (armada con la hora real de Perú) con voces generadas en ElevenLabs y música de fondo (`public/audio/pautas`, `public/audio/hora`). Al lanzarlas desde la cabina suenan para todos los oyentes.
- **AutoDJ**: `src/lib/radio.ts` decide qué suena y desde qué segundo, igual para todos; cada canción queda en `emisiones`.
- **Audio**: 41 pistas propias en `public/audio/` (generadas con `database/generar_audios.py`, sin derechos de terceros).
- **PWA**: `public/manifest.webmanifest` + `public/sw.js` (caché de páginas, API y audio) + cola sin red en IndexedDB (`src/scripts/api.ts`).
- **Seguridad**: contraseñas con bcrypt, sesión con token aleatorio en cookie httpOnly, roles en `src/middleware.ts`, SQL siempre con parámetros.

## Módulos

| Ruta | Módulo | Pantalla del Figma |
|---|---|---|
| `/` | Cabina | S02 · Cabina (al aire) y sus estados S02b–S02f |
| `/musica` | Música | S03 · Música y listas |
| `/parrilla` | Parrilla | S04 · Parrilla semanal |
| `/sonido` | Sonido | S05 · Sonido (diseño V8) |
| `/oyentes` | Oyentes | S07 · Oyentes y estadísticas |
| `/pedido` | Pedido de oyente | Actividad Práctica 16: registro por voz o teclado con cambio automático |
| `/estados` | Señales del sistema | Actividades 13 y 14: botón multimodal, banco de firmas (éxito, error, cancelación, progreso) y prueba a ciegas. Se abre desde Cabina → Avisos |

El nivel de interfaz se cambia con el botón de nivel de la barra superior y se recuerda en la PC.

## Niveles

| Nivel | Qué muestra |
|---|---|
| Básico | Pantallas propias y simplificadas: cabina con controles grandes, poner una canción a continuación, programación de hoy en solo lectura y oyentes con sus mensajes. Sin Sonido. |
| Intermedio | Los cinco módulos completos. |
| Avanzado | Lo del intermedio más: cola del AutoDJ con inserción por categorías, datos del servidor, editar y eliminar canciones (con doble confirmación) y compresor/limitador. |

## Estructura

```
src/
  styles/global.css      Tokens del diseño V8 (@theme) y componentes: tarjeta de vidrio, pastillas, botones
  layouts/App.astro      Plantilla a pantalla completa: fondo, barra superior, barra de transporte
  components/            Logo, Navbar, Transporte (barra inferior), Modal
  components/niveles/    Pantallas propias del nivel básico
  data/radio.ts          Datos de demostración (los mismos del Figma)
  pages/*.astro          Una página por módulo
  scripts/comun.ts       Reloj, nivel, avisos, modales, reproductor y micrófono
  scripts/*.ts           Lógica de cada módulo; basico.ts y avanzado.ts, la de esos niveles
public/img/              Foto del estudio y carátula
```

## Modo claro y oscuro

El botón ☀/🌙 de la barra superior cambia entre el tema oscuro (diseño V8) y el claro. La primera vez sigue la configuración del sistema operativo y luego recuerda la elección. Los colores de cada tema son variables en `src/styles/global.css` (`:root` para oscuro y `html[data-tema="claro"]` para claro). El espectro y la curva del ecualizador siguen oscuros en ambos temas, como las pantallas de un equipo de audio.

## Idiomas

El botón 🌐 de la barra superior cambia toda la interfaz entre **Español** y **Runasimi (Quechua)**, sin recargar, y la elección se recuerda en la PC.

- `src/i18n/idioma.ts`: motor de traducción. Recorre la página, cambia cada texto por su traducción y vigila los cambios para traducir también los avisos y estados que aparecen después.
- `src/i18n/es.json`: catálogo fuente. Todos los textos visibles agrupados por pantalla (`navegacion`, `cabina`, `musica`, `parrilla`, `sonido`, `oyentes`, `pedido`, `formatos`, `senales`).
- `src/i18n/qu.json`: las mismas claves traducidas al runasimi (grafía chanka), más `patrones` para textos con datos variables. En `npm run dev` la consola avisa si falta alguna clave.
- `src/i18n/formatos.ts`: formatos regionales del Perú para los dos idiomas: fecha DD/MM/AAAA, hora 24 h o 12 h (se elige en el menú 🌐 o tocando el reloj) y soles `S/ 1,260.00` (PEN).
- No se traducen los nombres propios (canciones, artistas, programas), los mensajes de los oyentes ni las órdenes de voz de la pantalla de pedido, porque el dictado del navegador solo entiende castellano.
- Para agregar otro idioma: copiar `es.json` como `en.json`, traducir los valores y sumarlo a `ARCHIVOS` y `DICC` en `idioma.ts`.

## Sonidos

Los botones principales y los avisos suenan (`src/scripts/sonidos.ts`, generados con Web Audio, sin archivos):

| Sonido | Cuándo |
|---|---|
| Clic corto | Al pulsar un botón principal, un cartucho o una pestaña |
| Dos notas que suben | Confirmación: guardado, aplicado al aire, añadido |
| Nota repetida | Advertencia: datos por revisar, acción que conviene mirar |
| Dos notas graves que bajan | Error: cruce de horarios, acción no permitida |
| Tres notas que suben / bajan | Micrófono abierto / cerrado |
| Alarma | La emisora quedó en silencio |

El botón 🔊 de la barra superior los silencia; la elección se recuerda en la PC.

### Firmas de estado (Actividades 13 y 14)

`src/scripts/firmas.ts` reúne en un solo lugar la firma visual, sonora y táctil de cada estado; la pantalla `/estados` la dibuja y la reproduce, y `src/components/BotonConfirmar.astro` es el botón multimodal reutilizable.

| Estado | Sonido | Vibración (ms) |
|---|---|---|
| Éxito | Dos notas que suben una quinta, 0,30 s | `[40]` |
| Error | Dos notas graves disonantes que bajan, 0,50 s | `[120, 60, 120, 60, 120]` |
| Cancelación | Dos notas suaves que bajan una tercera, 0,39 s | `[25, 120, 25]` |
| Progreso | Cuatro ticks iguales, 0,93 s | `[10, 290, 10, 290, 10, 290, 10]` |

La vibración solo funciona en celulares Android (Chrome). Para probarla: `npm run dev -- --host` y abrir en el celular la dirección *Network* que muestra la consola (misma red Wi-Fi). La prueba a ciegas guarda las respuestas en el navegador y arma sola la matriz de confusión.

## Datos

Los datos son de demostración. La conexión con AzuraCast (Now Playing, parrilla y oyentes) reemplaza a `src/data/radio.ts`.

## Diseño inclusivo (Actividad 18)

- **Alto contraste:** botón ◐ de la barra superior o `Alt + C`. Se activa solo si Windows o el navegador piden más contraste (`prefers-contrast: more`). Con el tema claro es negro sobre blanco, pensado para transmitir al sol; con el oscuro, blanco sobre negro. Usa colores planos, texto en negrita, bordes de 2 px y un foco de 3 px. Los estilos están al final de `src/styles/global.css`.
- **Atajos para una sola mano:** `M` micrófono, `N` siguiente canción, `A` AutoDJ, `I` identificación de emisora, `1`–`6` cartuchos, `/` buscador, `Alt + 1…5` módulos, `?` lista de atajos. No se activan mientras se escribe en un campo. Código: `src/scripts/atajos.ts` y `src/data/atajos.ts`.
- **Saltar al contenido:** el primer `Tab` de cada pantalla muestra el enlace.
- **Minimalismo funcional:** se quitaron la foto de fondo, el desenfoque de vidrio, las carátulas genéricas, los degradados y los brillos de neón.

## Conexión con AzuraCast (motor de la radio)

La app es la interfaz de cabina de **AzuraCast** (servidor de radio open source). Con estas variables en `.env`:

```
AZURACAST_URL=http://localhost:8080
AZURACAST_ESTACION=radio_epiis
AZURACAST_KEY=<clave API creada en AzuraCast → Mi cuenta → Claves API>
```

- El AutoDJ (Liquidsoap) e Icecast de AzuraCast emiten la música; `/escuchar` reproduce su stream real.
- La cabina lee de `/api/nowplaying` lo que suena, lo que sigue, el historial y los oyentes, y lo registra en MySQL.
- La cabina da órdenes: saltar canción, activar/desactivar listas y subir canciones (página **⚙ AzuraCast**).
- Si AzuraCast no está configurado o no responde (p. ej. en Railway), la radio sigue con su motor propio.

[English overview](README.en.md) | [DEVLOG](docs/DEVLOG.md) | [Evidencias](docs/evidence/README.md)
