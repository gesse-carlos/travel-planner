const googleHosts = new Set([
  'google.com', 'www.google.com', 'maps.google.com',
  'google.com.br', 'www.google.com.br', 'maps.google.com.br',
  'google.co.uk', 'www.google.co.uk', 'maps.google.co.uk',
]);
const shortHosts = new Set(['maps.app.goo.gl', 'goo.gl']);

export function getGoogleMapsUrl(value) {
  if (typeof value !== 'string' || value.length > 8192) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    if (googleHosts.has(url.hostname) && /^\/maps(?:\/|$)/.test(url.pathname)) return url;
    if (url.hostname === 'maps.app.goo.gl' && /^\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname)) return url;
    if (url.hostname === 'goo.gl' && /^\/maps\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname)) return url;
  } catch {
    return null;
  }
  return null;
}

export const isShortGoogleMapsUrl = (url) => shortHosts.has(url.hostname);

export function parseGoogleMapsRoute(value) {
  const url = getGoogleMapsUrl(value);
  if (!url || isShortGoogleMapsUrl(url) || !/^\/maps\/dir(?:\/|$)/.test(url.pathname)) return null;
  const origin = url.searchParams.get('origin');
  const destination = url.searchParams.get('destination');
  let points;
  if (origin && destination) {
    points = [origin, ...(url.searchParams.get('waypoints') || '').split('|').filter(Boolean), destination];
  } else {
    const parts = url.pathname.replace(/^\/maps\/dir\/?/, '').split('/');
    const end = parts.findIndex((part) => part.startsWith('@') || part.startsWith('data='));
    const raw = end < 0 ? parts : parts.slice(0, end);
    if (raw[raw.length - 1] === '') raw.pop();
    if (raw.some((part) => !part)) return null;
    try {
      points = raw.map((part) => decodeURIComponent(part.replace(/\+/g, ' ')));
    } catch {
      return null;
    }
  }
  points = points.map((point) => point.trim());
  if (points.length < 2 || points.length > 50 || points.some((point) => !point || point.length > 500)) return null;
  return points;
}

export async function importGoogleMapsRoute(value, signal) {
  const url = getGoogleMapsUrl(value);
  if (!url) throw new Error('Informe um link HTTPS válido do Google Maps.');
  if (!isShortGoogleMapsUrl(url)) {
    const points = parseGoogleMapsRoute(value);
    if (!points) throw new Error('Não foi possível identificar os locais neste link. Preencha os pontos manualmente.');
    return points;
  }
  let response;
  try {
    response = await fetch('/api/maps-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: value.trim() }),
      signal,
    });
  } catch {
    throw new Error('Não foi possível consultar o link. Preencha os pontos manualmente.');
  }
  let data;
  try { data = await response.json(); } catch { throw new Error('Não foi possível ler o link. Preencha os pontos manualmente.'); }
  if (!response.ok) throw new Error(data.error || 'Não foi possível ler o link. Preencha os pontos manualmente.');
  if (!Array.isArray(data.points) || data.points.length < 2 || data.points.length > 50
    || data.points.some((point) => typeof point !== 'string' || !point.trim() || point.length > 500)) {
    throw new Error('Não foi possível identificar os locais neste link. Preencha os pontos manualmente.');
  }
  return data.points;
}

