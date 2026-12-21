# DEVLOG — Radio EPIIS AI

## 2026-12-06 — Integración y selección del modelo

- Se mantuvo el despliegue existente de Astro, Express, MySQL, Nginx y Caddy en EC2.
- Se incorporó un endpoint autenticado que consulta candidatas reales de MySQL y utiliza Google Gemini mediante Interactions API.
- La salida se restringe mediante JSON Schema y se valida contra los IDs de las canciones candidatas.
- La clave se mantiene en el servidor, nunca en el navegador ni en el repositorio.
- El locutor conserva la aprobación manual antes de encolar canciones.
- Se probó `gemini-4-hydrogen`, que respondió HTTP 503 por alta demanda.
- `gemini-3.8-flash` agotó el tiempo de espera en la prueba realizada.
- `gemini-3.5-flash-lite` respondió HTTP 200 con estado `completed` y quedó configurado.

## 2026-12-07 — Despliegue y pruebas

- Se desplegó la versión V4.2 de la aplicación en la EC2 de producción.
- El endpoint de salud respondió correctamente y reportó MySQL conectado y 1,000 canciones.
- Se ejecutaron 20 pruebas unitarias del recomendador y 4 pruebas unitarias de integración Gemini: 24 aprobadas, 0 fallidas.
- Se ejecutó la evaluación comparativa de 20 solicitudes reales contra Gemini y la línea base determinista.
- Línea base: 15/20 aprobadas (75 % de cumplimiento operativo).
- Gemini 3.5 Flash-Lite: 19/20 aprobadas (95 % de cumplimiento operativo), con un caso fallido conservado.
- Gemini registró latencia media de 1,688.219 ms, P95 de 1,837.74 ms, 47,121 tokens de entrada y 9,154 de salida.
- El costo API estimado reportado fue USD 0.0370213 para 19 casos con costo disponible.
- Se configuró CloudWatch Agent en la EC2, grupo de logs con retención de siete días, métricas de tráfico HTTPS, dashboard y alarma 5xx.
- Se recuperaron eventos de Caddy desde CloudWatch Logs; las muestras verificadas mostraron HTTP 200 y cero errores 5xx.
- La alarma usa `notBreaching` para datos faltantes; no se considera un detector suficiente de caída total de la instancia.

## Evidencias

- La evaluación JSONL completa se generó en EC2 bajo `/home/ubuntu/radio-epiis-evidencias/` con nombre `comparacion-gemini-20261207T001221Z.jsonl`.
- La evidencia de despliegue Gemini se guardó en EC2 bajo `/home/ubuntu/radio-epiis-evidencias/`.
- El dashboard se llama `RADIO-EPIIS-Observabilidad` en `us-east-2`.
- Antes de publicar, descargar y adjuntar al repositorio las evidencias que se decida hacer públicas, después de revisar que no contengan secretos ni datos personales.

## Alcance y límites

Los datos de la biblioteca inicial son de demostración y sintéticos; no representan audiencia real. El 95 % es cumplimiento operativo del evaluador automatizado, no exactitud semántica general ni preferencia humana. El caso fallido no se elimina.
