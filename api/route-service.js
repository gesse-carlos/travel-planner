import { createClient } from '@supabase/supabase-js';

const validCoordinate = (point) => Array.isArray(point) && point.length === 2
  && point.every(Number.isFinite) && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90;

const normalize = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const contextualSearch = (query, city) => {
  const words = query.trim().split(/\s+/);
  const generic = ['torre', 'museu', 'catedral', 'igreja', 'palacio', 'parque'];
  const meaningful = words.filter((word) => !generic.includes(normalize(word)));
  const adapted = meaningful.length ? meaningful.join(' ') : query.trim();
  const context = typeof city === 'string' && city.trim().length <= 100 ? city.trim() : '';
  return context && !normalize(adapted).includes(normalize(context))
    ? `${adapted} ${context}`
    : adapted;
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  const key = process.env.ORS_API_KEY;
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!key || !supabaseUrl || !supabaseKey) {
    return res.status(503).json({ error: 'Serviço de rotas não configurado no servidor.' });
  }
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return res.status(401).json({ error: 'Entre na conta para utilizar o serviço de rotas.' });
  try {
    const client = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: 'Sessão inválida. Entre novamente.' });
    const { operation, query, coordinates, city } = req.body || {};
    let url;
    let options;
    if (['geocode', 'autocomplete'].includes(operation) && typeof query === 'string' && query.trim().length >= 3 && query.length <= 200) {
      if (operation === 'autocomplete') {
        const adapted = contextualSearch(query, city);
        const changed = adapted !== query.trim();
        const endpoint = changed && adapted.split(/\s+/).length > 1 ? 'search' : 'autocomplete';
        const searches = [{ endpoint, text: adapted }];
        if (changed) searches.push({ endpoint: 'autocomplete', text: query.trim() });
        const responses = await Promise.all(searches.map(({ endpoint: path, text }) =>
          fetch(`https://api.heigit.org/pelias/v1/${path}?${new URLSearchParams({ text, size: '5' })}`, {
            headers: { Authorization: key }, signal: AbortSignal.timeout(15000),
          })));
        const failed = responses.find((response) => !response.ok);
        if (failed) return res.status(failed.status === 429 ? 429 : 502).json({
          error: failed.status === 429 ? 'Limite do serviço de rotas atingido. Tente novamente mais tarde.' : 'O serviço de rotas não conseguiu atender à solicitação.',
        });
        const results = await Promise.all(responses.map((response) => response.json()));
        const seen = new Set();
        const features = results.flatMap((result) => Array.isArray(result.features) ? result.features : [])
          .filter((feature) => {
            const id = `${feature.properties?.label}|${JSON.stringify(feature.geometry?.coordinates)}`;
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          }).slice(0, 5);
        return res.status(200).json({ ...results[0], features });
      }
      const endpoint = operation === 'autocomplete' ? 'autocomplete' : 'search';
      url = `https://api.heigit.org/pelias/v1/${endpoint}?${new URLSearchParams({ text: query.trim(), size: '5' })}`;
      options = { headers: { Authorization: key } };
    } else if (operation === 'walking' && Array.isArray(coordinates) && coordinates.length >= 2 && coordinates.length <= 50 && coordinates.every(validCoordinate)) {
      url = 'https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson';
      options = { method: 'POST', headers: { Authorization: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ coordinates, instructions: false }) };
    } else {
      return res.status(400).json({ error: 'Pontos ou solicitação inválidos.' });
    }
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
    if (!response.ok) {
      return res.status(response.status === 429 ? 429 : 502).json({
        error: response.status === 429 ? 'Limite do serviço de rotas atingido. Tente novamente mais tarde.' : 'O serviço de rotas não conseguiu atender à solicitação.',
      });
    }
    const result = await response.json();
    return res.status(200).json(result);
  } catch {
    return res.status(502).json({ error: 'Não foi possível consultar o serviço de rotas. Tente novamente.' });
  }
}
