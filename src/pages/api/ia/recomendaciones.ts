import { seguro, json, error, cuerpo } from '../../../lib/http';
import { sql, uno } from '../../../lib/db';
import { programaEn } from '../../../lib/radio';
import { rankCandidates } from '../../../lib/recommender.mjs';
import { GeminiApiError, recommendWithGemini } from '../../../lib/gemini.mjs';
import { azuraConfigurado, archivosAzura } from '../../../lib/azuracast';
import { audioDisponible } from '../../../lib/audios';

export const POST = seguro(async ({ request, locals }) => {
  if (!locals.usuario) return error(401, 'Inicia sesion para utilizar Radio EPIIS AI.');

  const body = await cuerpo<{
    solicitud?: string;
    genero?: string;
    evitar_recientes?: boolean;
    limite?: number;
  }>(request);

  const solicitud = String(body.solicitud ?? '').trim().slice(0, 500);
  if (solicitud.length < 8) return error(400, 'Describe brevemente que seleccion musical necesitas.');

  const genero = String(body.genero ?? '').trim().slice(0, 50);
  const limite = Math.min(8, Math.max(3, Number(body.limite ?? 8) || 8));
  const evitarRecientes = body.evitar_recientes !== false;
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  if (!apiKey) return error(503, 'Gemini no esta configurado.', 'Configura GEMINI_API_KEY en el entorno del servicio app y recrea solamente ese contenedor.');

  const started = Date.now();
  const programa = await programaEn(Date.now());
  const listaId = programa?.lista_id ?? (await uno<{ id: number }>(
    'SELECT id FROM listas WHERE activa = 1 ORDER BY hora_ini LIMIT 1'
  ))?.id ?? null;
  const lista = listaId ? await uno<{ nombre: string }>('SELECT nombre FROM listas WHERE id = ?', [listaId]) : null;

  const canciones = await sql<any>(`
    SELECT c.id, c.titulo, c.artista_id, a.nombre AS artista, g.nombre AS genero,
           au.duracion_s AS duracion, au.archivo,
           COALESCE(e.reproducciones_7d, 0) AS reproducciones_7d,
           e.ultima_emision,
           COALESCE(p.pedidos_7d, 0) AS pedidos_7d,
           CASE WHEN lc.cancion_id IS NULL THEN 0 ELSE 1 END AS en_lista_programa
      FROM canciones c
      JOIN artistas a ON a.id = c.artista_id
      JOIN generos g ON g.id = c.genero_id
      JOIN audios au ON au.id = c.audio_id
      LEFT JOIN (
        SELECT cancion_id, COUNT(*) AS reproducciones_7d, MAX(inicio) AS ultima_emision
          FROM emisiones
         WHERE tipo = 'cancion' AND cancion_id IS NOT NULL
           AND inicio >= UTC_TIMESTAMP() - INTERVAL 7 DAY
         GROUP BY cancion_id
      ) e ON e.cancion_id = c.id
      LEFT JOIN (
        SELECT cancion_id, COUNT(*) AS pedidos_7d
          FROM pedidos
         WHERE cancion_id IS NOT NULL AND creado >= UTC_TIMESTAMP() - INTERVAL 7 DAY
         GROUP BY cancion_id
      ) p ON p.cancion_id = c.id
      LEFT JOIN lista_canciones lc ON lc.cancion_id = c.id AND lc.lista_id = ?
     WHERE c.activa = 1 AND g.nombre <> 'Jingles'
     ORDER BY c.id
     LIMIT 5000
  `, [listaId ?? 0]);

  // Solo se recomiendan canciones que de verdad pueden sonar: con AzuraCast conectado, las que están en su
  // biblioteca (si no, al aprobarla saldría «no está en la biblioteca de AzuraCast»); sin AzuraCast, las que
  // tienen su archivo en este servidor (el respaldo propio no puede tocar un archivo que no existe).
  const nombre = (a: string) => String(a ?? '').split('/').pop() ?? '';
  let reproducibles = canciones.filter((c: any) => audioDisponible(c.archivo));
  if (azuraConfigurado()) {
    try {
      const enAzura = new Set((await archivosAzura()).map((f) => nombre(f.path)));
      reproducibles = canciones.filter((c: any) => String(c.archivo ?? '').startsWith('azuracast/') || enAzura.has(nombre(c.archivo)));
    } catch { /* AzuraCast no responde: se usa el respaldo propio */ }
  }

  const artistas = await sql<{ artista_id: number }>(`
    SELECT DISTINCT c.artista_id
      FROM emisiones e JOIN canciones c ON c.id = e.cancion_id
     WHERE e.tipo = 'cancion' AND e.inicio >= UTC_TIMESTAMP() - INTERVAL 60 MINUTE
  `);

  const generoNormalizado = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('es');
  const cancionesFiltradas = genero
    ? reproducibles.filter((c: any) => generoNormalizado(c.genero) === generoNormalizado(genero))
    : reproducibles;
  const rankear = (lista: any[], evitar: boolean) => rankCandidates(lista, {
    genre: genero,
    recentArtistIds: artistas.map((a) => a.artista_id),
    avoidRecent: evitar,
    limit: 20,
  });
  // Si la biblioteca que puede sonar en este servidor es pequeña, el filtro de 2 h puede vaciarla:
  // entonces se relaja (se avisa en el contexto) en vez de dejar al locutor sin sugerencias.
  let rankingBase = rankear(cancionesFiltradas, evitarRecientes);
  let filtroRelajado = false;
  if (!rankingBase.length && evitarRecientes) { rankingBase = rankear(cancionesFiltradas, false); filtroRelajado = rankingBase.length > 0; }
  if (!rankingBase.length && !genero && reproducibles.length === 0) { rankingBase = rankear(canciones.filter((c: any) => c.archivo), false); filtroRelajado = rankingBase.length > 0; }

  const candidatos = rankingBase.map((c: any) => ({
    id: Number(c.id),
    titulo: String(c.titulo),
    artista: String(c.artista),
    genero: String(c.genero),
    duracion_segundos: Number(c.duracion ?? 0),
    reproducciones_7d: Number(c.reproducciones_7d ?? 0),
    pedidos_7d: Number(c.pedidos_7d ?? 0),
    en_lista_programa: Number(c.en_lista_programa ?? 0) === 1,
    horas_desde_emision: c.horas_desde_emision,
    puntuacion_base: Number(c.puntuacion ?? 0),
  }));

  if (!candidatos.length) {
    return error(409, 'No hay canciones candidatas con las restricciones actuales.', 'Desactiva la opcion de evitar canciones emitidas en las ultimas dos horas o cambia el genero.');
  }

  const contexto = {
    programa: programa?.nombre ?? 'AutoDJ',
    lista: lista?.nombre ?? null,
    genero_solicitado: genero || null,
    evitar_canciones_ultimas_2h: evitarRecientes && !filtroRelajado,
    filtro_relajado: filtroRelajado ? 'No quedaban canciones fuera de las últimas 2 h: se incluyeron también las recientes.' : null,
    ventana_de_rotacion_dias: 7,
    ventana_de_artista_minutos: 60,
  };

  // Cadena de modelos: si el principal está saturado (503/429), se prueba el siguiente de la misma familia.
  const respaldos = (process.env.GEMINI_MODELOS_RESPALDO ?? 'gemini-3.1-flash-lite,gemini-3.5-flash')
    .split(',').map((m) => m.trim()).filter((m) => m && m !== model);
  const modelos = [model, ...respaldos];
  let modeloUsado = model;
  try {
    let ai: any;
    for (let i = 0; ; i++) {
      modeloUsado = modelos[i];
      try {
        ai = await recommendWithGemini({ apiKey, model: modeloUsado, solicitud, contexto, candidatos, limite });
        break;
      } catch (e: any) {
        const saturado = e instanceof GeminiApiError && /^(503|429|500|UNAVAILABLE|RESOURCE_EXHAUSTED|INTERNAL|NOT_FOUND|404)$/.test(String(e.providerCode));
        if (!saturado || i + 1 >= modelos.length) throw e;
        console.warn(JSON.stringify({ event: 'radio_epiis.gemini_fallback', from: modeloUsado, to: modelos[i + 1], code: e.providerCode }));
      }
    }

    const porId = new Map(candidatos.map((c) => [c.id, c]));
    const vistos = new Set<number>();
    const items = ai.parsed.recomendaciones
      .filter((r: any) => Number.isInteger(Number(r.cancion_id)) && porId.has(Number(r.cancion_id)))
      .filter((r: any) => !vistos.has(Number(r.cancion_id)) && (vistos.add(Number(r.cancion_id)), true))
      .slice(0, limite)
      .map((r: any) => {
        const c = porId.get(Number(r.cancion_id))!;
        return {
          ...c,
          motivo: String(r.motivo ?? '').slice(0, 260),
          afinidad_gemini: Math.max(0, Math.min(100, Math.round(Number(r.afinidad) || 0))),
        };
      })
      .filter((r: any) => r.motivo.length > 0);

    if (!items.length) throw new GeminiApiError('Gemini no selecciono IDs validos de la biblioteca enviada.', 502, 'NO_VALID_SONG_IDS');

    const elapsed = Date.now() - started;
    const usage = ai.usage ?? {};
    console.info(JSON.stringify({
      event: 'radio_epiis.gemini_recommendations',
      provider: 'Google Gemini API',
      model: modeloUsado,
      elapsed_ms: elapsed,
      candidates: candidatos.length,
      recommendations: items.length,
      input_tokens: usage.total_input_tokens ?? null,
      output_tokens: usage.total_output_tokens ?? null,
      status: 'ok',
    }));

    return json({
      proveedor: 'Google Gemini API',
      modelo: modeloUsado,
      interfaz: 'Interactions API',
      latencia_ms: elapsed,
      contexto,
      resumen: String(ai.parsed.resumen ?? '').slice(0, 500),
      introduccion: String(ai.parsed.introduccion ?? '').slice(0, 500),
      total_candidatas: candidatos.length,
      total_recomendadas: items.length,
      tokens: {
        entrada: usage.total_input_tokens ?? null,
        salida: usage.total_output_tokens ?? null,
        total: usage.total_tokens ?? null,
      },
      aviso_datos: 'La instalacion inicial contiene historial sintetico de demostracion. Las metricas de rotacion y pedidos deben interpretarse como datos de prueba hasta acumular emisiones reales.',
      items,
    });
  } catch (e: any) {
    if (e instanceof GeminiApiError) {
      console.error(JSON.stringify({ event: 'radio_epiis.gemini_error', model, provider_code: e.providerCode, status: e.status }));
      // Respaldo: si Gemini no responde, el locutor recibe la seleccion del recomendador por reglas (sin IA),
      // marcada como tal. Nada sale al aire sin su aprobacion, igual que con Gemini.
      const items = candidatos.slice(0, limite).map((c) => {
        const base = rankingBase.find((r: any) => Number(r.id) === c.id);
        return {
          ...c,
          motivo: `Sin IA: ${((base?.razones ?? []) as string[]).join('; ') || 'Mejor puntuación por reglas'}.`.slice(0, 260),
          afinidad_gemini: c.puntuacion_base,
        };
      });
      return json({
        proveedor: 'Respaldo sin IA (reglas)',
        modelo: `${modelos.join(', ')} no disponibles`,
        interfaz: 'Recomendador por reglas',
        respaldo: true,
        latencia_ms: Date.now() - started,
        contexto,
        resumen: `Gemini no respondió (${e.message.slice(0, 120)}). Se muestra la selección del recomendador sin IA; vuelve a consultar en un momento.`,
        introduccion: '',
        total_candidatas: candidatos.length,
        total_recomendadas: items.length,
        tokens: { entrada: null, salida: null, total: null },
        items,
      });
    }
    throw e;
  }
});
