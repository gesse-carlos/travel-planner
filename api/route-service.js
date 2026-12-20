import { createClient } from '@supabase/supabase-js';
import iso3166 from 'iso-3166-1';
import { getCanonicalPlaceQuery } from '../src/data/placeAliases.js';
import { getCountryCode } from '../src/data/countries.js';

const validCoordinate = (point) => Array.isArray(point) && point.length === 2
  && point.every(Number.isFinite) && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90;

const normalize = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const countryNames = new Map();
const displayNames = ['en', 'pt-BR'].map((locale) => new Intl.DisplayNames([locale], { type: 'region' }));
for (const country of iso3166.all()) {
  for (const name of [country.country, ...displayNames.map((display) => display.of(country.alpha2))]) {
    countryNames.set(normalize(name), country.alpha2);
  }
}
const countryCode = (value) => {
  if (typeof value !== 'string' || !value.trim() || value.length > 100) return undefined;
  const text = value.trim();
  const known = getCountryCode(text);
  const code = known === 'uk' ? 'GB' : known?.toUpperCase();
  return (code && iso3166.whereAlpha2(code)?.alpha2)
    || iso3166.whereAlpha2(text)?.alpha2
    || iso3166.whereAlpha3(text)?.alpha2
    || countryNames.get(normalize(text));
};
const featureCountry = (feature) => {
  const properties = feature.properties || {};
  const abbreviation = typeof properties.country_a === 'string' ? properties.country_a.trim() : '';
  const code = abbreviation ? countryCode(abbreviation) : undefined;
  const nameCode = properties.country ? countryCode(properties.country) : undefined;
  if (abbreviation && !code) return undefined;
  if (code && nameCode && code !== nameCode) return undefined;
  return code || nameCode;
};
const contextualSearch = (query, city) => {
  const adapted = query.trim();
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
    const { operation, query, coordinates, city, country, countries = [] } = req.body || {};
    let url;
    let options;
    if (['geocode', 'autocomplete'].includes(operation) && typeof query === 'string' && query.trim().length >= 3 && query.length <= 200) {
      if (!Array.isArray(countries) || countries.length > 50 || countries.some((value) => !countryCode(value))
        || (country && !countryCode(country))) {
        return res.status(400).json({ error: 'Não foi possível identificar um país da viagem. Verifique os países cadastrados.' });
      }
      const selectedCountry = countryCode(country);
      const allowedCountries = [...new Set([selectedCountry, ...countries.map(countryCode)].filter(Boolean))];
      if (!allowedCountries.length) {
        return res.status(400).json({ error: 'Selecione um país ou cadastre um destino para limitar a busca de lugares.' });
      }
      let focus;
      if (selectedCountry && typeof city === 'string' && city.trim() && city.trim().length <= 100) {
        const params = new URLSearchParams({ text: city.trim(), layers: 'locality', 'boundary.country': selectedCountry, size: '5' });
        const cityResponse = await fetch(`https://api.heigit.org/pelias/v1/search?${params}`, {
          headers: { Authorization: key }, signal: AbortSignal.timeout(15000),
        });
        if (!cityResponse.ok) return res.status(cityResponse.status === 429 ? 429 : 502).json({
          error: cityResponse.status === 429 ? 'Limite do serviço de rotas atingido. Tente novamente mais tarde.' : 'O serviço de rotas não conseguiu atender à solicitação.',
        });
        const cityResult = await cityResponse.json();
        const match = (Array.isArray(cityResult.features) ? cityResult.features : []).find((feature) =>
          feature.properties?.layer === 'locality'
          && typeof feature.properties.name === 'string'
          && normalize(feature.properties.name.trim()) === normalize(city.trim())
          && featureCountry(feature) === selectedCountry
          && validCoordinate(feature.geometry?.coordinates));
        if (match) focus = match.geometry.coordinates;
      }
      const searchParams = (text) => {
        const params = new URLSearchParams({ text, size: '5' });
        if (allowedCountries.length) params.set('boundary.country', allowedCountries.join(','));
        if (focus) {
          params.set('focus.point.lon', String(focus[0]));
          params.set('focus.point.lat', String(focus[1]));
        }
        return params;
      };
      if (operation === 'autocomplete') {
        const adapted = getCanonicalPlaceQuery(query, city) || contextualSearch(query, city);
        const changed = adapted !== query.trim();
        const endpoint = changed && adapted.split(/\s+/).length > 1 ? 'search' : 'autocomplete';
        const searches = [{ endpoint, text: adapted }];
        if (changed) searches.push({ endpoint: 'autocomplete', text: query.trim() });
        const responses = await Promise.all(searches.map(({ endpoint: path, text }) =>
          fetch(`https://api.heigit.org/pelias/v1/${path}?${searchParams(text)}`, {
            headers: { Authorization: key }, signal: AbortSignal.timeout(15000),
          })));
        const failed = responses.find((response) => !response.ok);
        if (failed) return res.status(failed.status === 429 ? 429 : 502).json({
          error: failed.status === 429 ? 'Limite do serviço de rotas atingido. Tente novamente mais tarde.' : 'O serviço de rotas não conseguiu atender à solicitação.',
        });
        const results = await Promise.all(responses.map((response) => response.json()));
        const seen = new Set();
        let unidentifiedCountries = 0;
        const features = results.flatMap((result) => Array.isArray(result.features) ? result.features : [])
          .filter((feature) => {
            const resultCountry = featureCountry(feature);
            if (!resultCountry) { unidentifiedCountries += 1; return false; }
            if (allowedCountries.length && !allowedCountries.includes(resultCountry)) return false;
            const id = `${feature.properties?.label}|${JSON.stringify(feature.geometry?.coordinates)}`;
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          }).slice(0, 5);
        return res.status(200).json({ ...results[0], features, unidentifiedCountries });
      }
      url = `https://api.heigit.org/pelias/v1/search?${searchParams(query.trim())}`;
      options = { headers: { Authorization: key } };
      const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
      if (!response.ok) return res.status(response.status === 429 ? 429 : 502).json({
        error: response.status === 429 ? 'Limite do serviço de rotas atingido. Tente novamente mais tarde.' : 'O serviço de rotas não conseguiu atender à solicitação.',
      });
      const result = await response.json();
      let unidentifiedCountries = 0;
      const features = (Array.isArray(result.features) ? result.features : []).filter((feature) => {
        const resultCountry = featureCountry(feature);
        if (!resultCountry) { unidentifiedCountries += 1; return false; }
        return !allowedCountries.length || allowedCountries.includes(resultCountry);
      });
      return res.status(200).json({ ...result, features, unidentifiedCountries });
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
