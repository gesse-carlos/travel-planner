import { getGoogleMapsUrl, isShortGoogleMapsUrl, parseGoogleMapsRoute } from '../src/lib/googleMapsRoute.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  const url = getGoogleMapsUrl(req.body?.url);
  if (!url || !isShortGoogleMapsUrl(url)) {
    return res.status(400).json({ error: 'Informe um link curto válido do Google Maps.' });
  }
  try {
    const response = await fetch(url.href, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(10000) });
    if (![301, 302, 303, 307, 308].includes(response.status)) {
      return res.status(422).json({ error: 'Não foi possível expandir o link. Preencha os pontos manualmente.' });
    }
    const location = response.headers.get('location');
    const points = location && parseGoogleMapsRoute(location);
    if (!points) return res.status(422).json({ error: 'Não foi possível identificar os locais. Preencha os pontos manualmente.' });
    return res.status(200).json({ points });
  } catch {
    return res.status(502).json({ error: 'Não foi possível consultar o link. Preencha os pontos manualmente.' });
  }
}
