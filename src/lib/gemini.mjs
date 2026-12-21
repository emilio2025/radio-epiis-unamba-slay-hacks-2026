const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';

export const GEMINI_JSON_SCHEMA = {
  type: 'object',
  properties: {
    resumen: { type: 'string' },
    introduccion: { type: 'string' },
    recomendaciones: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          cancion_id: { type: 'integer' },
          motivo: { type: 'string' },
          afinidad: { type: 'integer' },
        },
        required: ['cancion_id', 'motivo', 'afinidad'],
      },
    },
  },
  required: ['resumen', 'introduccion', 'recomendaciones'],
};

export class GeminiApiError extends Error {
  constructor(message, status = 502, providerCode = 'GEMINI_ERROR') {
    super(message);
    this.name = 'GeminiApiError';
    this.status = status;
    this.providerCode = providerCode;
  }
}

function textoDeInteraccion(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) return data.output_text;
  const steps = Array.isArray(data?.steps) ? data.steps : [];
  return steps
    .filter((step) => step?.type === 'model_output')
    .flatMap((step) => Array.isArray(step.content) ? step.content : [])
    .filter((part) => part?.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('\n')
    .trim();
}

export async function recommendWithGemini({
  apiKey,
  model = 'gemini-3.5-flash-lite',
  solicitud,
  contexto,
  candidatos,
  limite = 8,
  fetchImpl = fetch,
}) {
  if (!apiKey) throw new GeminiApiError('Falta configurar GEMINI_API_KEY en el servidor.', 503, 'MISSING_API_KEY');
  if (!Array.isArray(candidatos) || candidatos.length === 0) {
    throw new GeminiApiError('No hay canciones candidatas para analizar.', 409, 'NO_CANDIDATES');
  }

  const systemInstruction = [
    'Eres Radio EPIIS AI, copiloto de programacion de una emisora universitaria de Abancay, Peru.',
    'Tu proveedor es Google y tu modelo es Gemini. Seleccionas canciones exclusivamente de la lista de candidatas recibida.',
    'Nunca inventes canciones, artistas, generos, metricas ni identificadores.',
    'Respeta la solicitud del locutor, el programa actual, el genero solicitado y la restriccion de no repetir canciones recientes.',
    'Busca variedad de artistas cuando existan alternativas. Usa pedidos y rotacion solo como senales auxiliares.',
    'La lista de candidatas es la unica fuente valida. Devuelve solo sus cancion_id, sin duplicados y como maximo el limite indicado.',
    'El motivo debe explicar brevemente la relacion entre los metadatos disponibles y la solicitud. No afirmes conocer gustos individuales de oyentes.',
    'La afinidad es una estimacion del modelo entre 0 y 100, no una probabilidad calibrada ni una medicion objetiva.',
    'Redacta en espanol claro. La introduccion radial debe ser breve y no afirmar datos que no esten en el contexto.',
  ].join(' ');

  const input = JSON.stringify({
    solicitud,
    contexto,
    limite,
    candidatas: candidatos,
  });

  const body = {
    model,
    system_instruction: systemInstruction,
    input,
    generation_config: {
      thinking_level: 'low',
      max_output_tokens: 1400,
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: GEMINI_JSON_SCHEMA,
    },
    store: false,
  };

  // Gemini responde 503 (alta demanda) o 429 de forma pasajera: se reintenta una vez; si sigue, el endpoint prueba otro modelo.
  const ESPERAS_MS = [1500];
  let response;
  for (let intento = 0; ; intento++) {
  try {
    response = await fetchImpl(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
        'Api-Revision': '2026-05-20',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45000),
    });
  } catch (cause) {
    const message = cause?.name === 'TimeoutError'
      ? 'Gemini excedio el tiempo maximo de respuesta.'
      : 'No se pudo establecer conexion con Gemini.';
    throw new GeminiApiError(message, 502, cause?.name ?? 'NETWORK_ERROR');
  }
  if (![429, 500, 503].includes(response.status) || intento >= ESPERAS_MS.length) break;
  await new Promise((r) => setTimeout(r, ESPERAS_MS[intento]));
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const providerMessage = String(data?.error?.message ?? 'Error del proveedor Gemini').slice(0, 220);
    const status = response.status === 429 ? 429 : response.status === 401 || response.status === 403 ? 502 : 502;
    throw new GeminiApiError(`Gemini respondio HTTP ${response.status}: ${providerMessage}`, status, String(data?.error?.status ?? response.status));
  }

  if (data?.status && data.status !== 'completed') {
    throw new GeminiApiError(`La interaccion Gemini termino con estado ${data.status}.`, 502, String(data.status));
  }

  const text = textoDeInteraccion(data);
  if (!text) throw new GeminiApiError('Gemini no devolvio contenido de texto estructurado.', 502, 'EMPTY_OUTPUT');

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new GeminiApiError('Gemini devolvio una respuesta que no se pudo interpretar como JSON.', 502, 'INVALID_JSON');
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.recomendaciones)) {
    throw new GeminiApiError('La respuesta de Gemini no cumple el esquema de recomendaciones.', 502, 'INVALID_SCHEMA');
  }

  return {
    parsed,
    interactionId: data.id ?? null,
    usage: data.usage ?? null,
    status: data.status ?? 'completed',
  };
}
