# ADR-0004: Recomendaciones musicales con Gemini 3.5 Flash-Lite desde el backend, con aprobación del locutor

Estado: aceptada con validación experimental · Autor: Jhosep Emilio Paniagua Ferrel · Fecha: 2026-12-07

**¿Incluir o descartar la IA en cada función?**

| Función | ¿IA? | Razón |
|---|---|---|
| Recomendar canciones al locutor según el programa, la rotación y los pedidos | Sí | Mejoró el cumplimiento de 75 % a 95 % frente a la regla fija (ver Evidencia) |
| Reloj del AutoDJ, cola y paso de canciones | No | Debe ser determinista y en tiempo real; una latencia de 1,7 s no es aceptable al aire |
| Autenticación, parrilla y registro de emisiones | No | Reglas exactas; no hay nada que inferir |
| Voces de pautas e ID de la emisora | IA generativa fuera de línea (ElevenLabs) | Se generaron una vez como archivos; no se llama a la IA en tiempo de ejecución |

## Contexto

Radio EPIIS necesita una capacidad generativa que ayude al locutor a preparar selecciones musicales contextualizadas. El modelo no debe inventar canciones ni operar directamente el AutoDJ. La biblioteca y el historial permanecen en MySQL.

## Decisión

Integrar Google Gemini API mediante Interactions API, usando `gemini-3.5-flash-lite`. La llamada se realiza exclusivamente desde el backend Node.js con `GEMINI_API_KEY` almacenada como secreto de entorno. La solicitud usa salida estructurada JSON Schema y `store: false`.

Antes de invocar el modelo, el backend consulta MySQL y construye una lista limitada de canciones candidatas. Gemini recibe metadatos musicales y contadores agregados, no datos personales de oyentes. El backend valida que cada ID devuelto pertenezca a las candidatas y que no haya duplicados. El locutor aprueba manualmente cada canción antes de encolarla.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| Recomendador determinista sin IA (reglas por rotación y artista) | 1,2 ms de latencia, costo cero, siempre disponible | 15/20 casos aprobados; falla en diversidad de artistas y secuencia musical |
| Gemini 3.5 Flash-Lite desde el backend | 19/20 casos aprobados; salida estructurada validable | 1,7 s de latencia media; depende de la API de Google; costo por token |
| Otros proveedores (OpenAI, Anthropic Claude) | Alternativas viables | No se evaluaron con el conjunto de 20 casos en el plazo de la hackatón |

## Validación experimental

El 2026-12-07 se ejecutaron 20 solicitudes reales secuenciales contra Gemini y se compararon con la línea base:

- Línea base: 15/20 aprobadas (75 %).
- Gemini: 19/20 aprobadas (95 %).
- Latencia media de Gemini: 1,688.219 ms; P95: 1,837.74 ms.
- Tokens reportados: 47,121 de entrada y 9,154 de salida.
- Costo API estimado reportado: USD 0.0370213 para 19 casos con costo disponible.
- Se conserva un caso fallido de Gemini (caso 11, Criolla / pedidos).

El resultado mide cumplimiento operativo de los criterios automatizados del conjunto de prueba, no calidad musical universal ni preferencia humana. Los datos de MySQL utilizados para la evaluación son sintéticos de demostración. Ver `docs/IA_VALIDACION.md`.

## Qué pasa cuando se equivoca o falla

- El backend descarta cualquier ID que no esté entre las candidatas de MySQL y los duplicados, así que el modelo no puede inventar canciones.
- Desde el 2026-12-20 las candidatas son solo canciones reproducibles: con AzuraCast conectado, las que están en su biblioteca; sin AzuraCast, las que tienen su archivo en el servidor.
- El locutor aprueba cada canción antes de encolarla; una mala recomendación no llega al aire sola.
- Si Gemini no responde, la radio sigue con el AutoDJ y el locutor puede usar el recomendador determinista.

## Consecuencias

- La generación depende de conectividad y disponibilidad de Google Gemini API.
- La clave no se incluye en el frontend ni en el repositorio.
- El backend registra proveedor, modelo, latencia, cantidad de candidatas y tokens; no debe registrar la clave ni datos personales.
- Si Gemini falla, el locutor puede continuar usando el AutoDJ y las funciones convencionales; no se agregan canciones automáticamente.
- La generación añade latencia frente al recomendador determinista.
- La cuota y el costo dependen del nivel de facturación y de las tarifas vigentes del proveedor.
- El locutor conserva la decisión final sobre cada canción recomendada.

## Evidencia

- [IA_VALIDACION.md](../IA_VALIDACION.md) y [`docs/evidence/gemini-summary.json`](../evidence/gemini-summary.json): 20 casos, aciertos, latencia, tokens y costo, con el caso fallido conservado.
