import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/route-service.js';
import { getCanonicalPlaceQuery } from '../data/placeAliases.js';

const getUser = vi.hoisted(() => vi.fn());
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { getUser } }) }));

const response = () => {
  const res = { setHeader: vi.fn(), status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  return res;
};
const setupSearch = () => {
  vi.stubEnv('ORS_API_KEY', 'private');
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
  getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
};
const feature = (label, country, coordinates = [2.29, 48.85]) => ({
  properties: { label, ...(country ? { country_a: country } : {}) },
  geometry: { coordinates },
});
const ok = (features) => ({ ok: true, json: async () => ({ features }) });
const search = (body, res) => handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', ...body } }, res);

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe('AC-TRANSPORTE-07: acesso ao serviço de rotas', () => {
  it('AC-TRANSPORTE-07: reconhece aliases exatos sem distinguir caixa ou acentos', () => {
    expect(getCanonicalPlaceQuery('  PALÁCIO DE BUCKINGHAM  ')).toBe('Buckingham Palace, London, United Kingdom');
    expect(getCanonicalPlaceQuery('scalinata di trinità dei monti')).toBe('Spanish Steps, Rome, Italy');
    expect(getCanonicalPlaceQuery('LUGANO SUÍÇA')).toBe('Lugano, Switzerland');
    expect(getCanonicalPlaceQuery('Notre-Dame')).toBe('Notre-Dame Cathedral, Paris, France');
    expect(getCanonicalPlaceQuery('torre eiffel paris')).toBe('Tour Eiffel Paris');
    expect(getCanonicalPlaceQuery('Eiffel Tower Paris')).toBe('Tour Eiffel Paris');
    expect(getCanonicalPlaceQuery('Notre-Dame Paris')).toBe('Notre-Dame Cathedral, Paris, France');
    expect(getCanonicalPlaceQuery('EIFFEL TOWER Paris', 'PARIS')).toBe('Tour Eiffel Paris');
    expect(getCanonicalPlaceQuery('CATEDRAL NOTRE DAME, PÁRIS', 'Paris')).toBe('Notre-Dame Cathedral, Paris, France');
    expect(getCanonicalPlaceQuery('torre eiffel à noite paris', 'Paris')).toBeUndefined();
    expect(getCanonicalPlaceQuery('torre eiffel à noite')).toBeUndefined();
    expect(getCanonicalPlaceQuery('museu da torre')).toBeUndefined();
  });

  it('rejeita ausência de sessão e pontos inválidos sem consultar o provedor', async () => {
    vi.stubEnv('ORS_API_KEY', 'private');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const noSession = response();
    await handler({ method: 'POST', headers: {}, body: {} }, noSession);
    expect(noSession.status).toHaveBeenCalledWith(401);
    getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    const invalid = response();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'walking', coordinates: [[500, 48], [2, 48]] } }, invalid);
    expect(invalid.status).toHaveBeenCalledWith(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('envia busca explícita ao endpoint atual de geocodificação', async () => {
    vi.stubEnv('ORS_API_KEY', 'private');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
    getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [] }) });
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'geocode', query: 'Torre Eiffel, Paris', countries: ['fr'] } }, res);
    expect(fetch.mock.calls[0][0]).toContain('https://api.heigit.org/pelias/v1/search?');
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('private');
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('encaminha autocomplete ao endpoint próprio sem divulgar chave ao navegador', async () => {
    vi.stubEnv('ORS_API_KEY', 'private');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
    getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [] }) });
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'Torre', countries: ['fr'] } }, res);
    expect(fetch.mock.calls[0][0]).toContain('https://api.heigit.org/pelias/v1/autocomplete?');
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('AC-TRANSPORTE-07: consulta o alias canônico e a busca original sem duplicar resultados', async () => {
    vi.stubEnv('ORS_API_KEY', 'private');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
    getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    const feature = { properties: { label: 'Tour Eiffel, Paris, France', country_a: 'FRA' }, geometry: { coordinates: [2.29, 48.85] } };
    const other = { properties: { label: 'Torre Eiffel, Bolivia', country_a: 'BOL' }, geometry: { coordinates: [-65, -19] } };
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [feature] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [feature, other] }) });
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'torre eiffel paris', city: 'Paris', countries: ['fr'] } }, res);
    const first = new URL(fetch.mock.calls[0][0]);
    expect(first.pathname).toBe('/pelias/v1/search');
    expect(first.searchParams.get('text')).toBe('Tour Eiffel Paris');
    expect(new URL(fetch.mock.calls[1][0]).searchParams.get('text')).toBe('torre eiffel paris');
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ features: [feature] }));
  });

  it('AC-TRANSPORTE-07: usa resultados originais se a consulta canônica não retornar locais', async () => {
    vi.stubEnv('ORS_API_KEY', 'private');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
    getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    const feature = { properties: { label: 'Notre-Dame, Paris', country_a: 'FRA' }, geometry: { coordinates: [2.35, 48.85] } };
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [feature] }) });
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'notre-dame', city: 'Paris', countries: ['fr'] } }, res);
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get('text')).toBe('Notre-Dame Cathedral, Paris, France');
    expect(new URL(fetch.mock.calls[1][0]).searchParams.get('text')).toBe('notre-dame');
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ features: [feature] }));
  });

  it('AC-TRANSPORTE-07: preserva palavras e busca original quando não há alias exato', async () => {
    vi.stubEnv('ORS_API_KEY', 'private');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
    getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [] }) });
    vi.stubGlobal('fetch', fetch);
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'museu da torre', city: 'Paris', countries: ['fr'] } }, response());
    const first = new URL(fetch.mock.calls[0][0]);
    expect(first.pathname).toBe('/pelias/v1/search');
    expect(first.searchParams.get('text')).toBe('museu da torre Paris');
    expect(new URL(fetch.mock.calls[1][0]).searchParams.get('text')).toBe('museu da torre');
    fetch.mockClear();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'torre eiffel à noite', countries: ['fr'] } }, response());
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get('text')).toBe('torre eiffel à noite');
  });

  it('AC-TRANSPORTE-07: limita ambas as buscas aos países da viagem e usa o foco confirmado de Paris', async () => {
    setupSearch();
    const paris = { properties: { name: 'Paris', layer: 'locality', country_a: 'FRA' }, geometry: { coordinates: [2.35, 48.86] } };
    const eiffel = feature('Tour Eiffel, Paris, France', 'FRA');
    const unknown = feature('Local sem país');
    const fetch = vi.fn()
      .mockResolvedValueOnce(ok([paris]))
      .mockResolvedValueOnce(ok([eiffel, feature('Paris, Tennessee', 'USA'), unknown]))
      .mockResolvedValueOnce(ok([eiffel, feature('Eiffel, Chile', 'CHL'), feature('Eiffel, Ecuador', 'ECU')]));
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await search({ query: 'TÓRRE EIFFEL PARIS', city: 'Paris', country: 'França', countries: ['uk', 'fr', 'it', 'ch', 'nl'] }, res);
    const [cityUrl, canonicalUrl, originalUrl] = fetch.mock.calls.map(([url]) => new URL(url));
    expect(cityUrl.searchParams.get('boundary.country')).toBe('FR');
    expect(canonicalUrl.searchParams.get('text')).toBe('Tour Eiffel Paris');
    expect(originalUrl.searchParams.get('text')).toBe('TÓRRE EIFFEL PARIS');
    for (const url of [canonicalUrl, originalUrl]) {
      expect(url.searchParams.get('boundary.country')).toBe('FR,GB,IT,CH,NL');
      expect(url.searchParams.get('focus.point.lon')).toBe('2.35');
      expect(url.searchParams.get('focus.point.lat')).toBe('48.86');
    }
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ features: [eiffel], unidentifiedCountries: 1 }));
  });

  it('AC-TRANSPORTE-07: preserva a busca sem alias e os filtros quando não encontra foco confiável', async () => {
    setupSearch();
    const wrongCity = { properties: { name: 'Paris', layer: 'locality', country_a: 'USA' }, geometry: { coordinates: [-88, 36] } };
    const fetch = vi.fn().mockResolvedValueOnce(ok([wrongCity])).mockResolvedValue(ok([]));
    vi.stubGlobal('fetch', fetch);
    await search({ query: 'museu da torre', city: 'Paris', country: 'FR', countries: ['fr'] }, response());
    const [, contextual, original] = fetch.mock.calls.map(([url]) => new URL(url));
    expect(contextual.searchParams.get('text')).toBe('museu da torre Paris');
    expect(original.searchParams.get('text')).toBe('museu da torre');
    for (const url of [contextual, original]) {
      expect(url.searchParams.get('boundary.country')).toBe('FR');
      expect(url.searchParams.has('focus.point.lat')).toBe(false);
    }
  });

  it('AC-TRANSPORTE-07: permite destino suíço a partir de Milão sem admitir países externos', async () => {
    setupSearch();
    const swiss = feature('Zürich, Switzerland', 'CHE', [8.54, 47.37]);
    const fetch = vi.fn().mockResolvedValueOnce(ok([]))
      .mockResolvedValueOnce(ok([]))
      .mockResolvedValueOnce(ok([swiss, feature('Zurich, USA', 'USA')]));
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await search({ query: 'Zürich', city: 'Milão', country: 'Itália', countries: ['it', 'ch'] }, res);
    const urls = fetch.mock.calls.map(([url]) => new URL(url));
    expect(urls[0].searchParams.get('boundary.country')).toBe('IT');
    expect(urls.slice(1).map((url) => url.searchParams.get('boundary.country'))).toEqual(['IT,CH', 'IT,CH']);
    expect(urls[2].searchParams.get('text')).toBe('Zürich');
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ features: [swiss] }));
  });

  it('AC-TRANSPORTE-07: aceita nome de país identificável e omite metadados contraditórios ou ausentes', async () => {
    setupSearch();
    const named = { ...feature('Museu, Japão'), properties: { label: 'Museu, Japão', country: 'Japan' } };
    const conflict = { ...feature('Inválido', 'USA'), properties: { label: 'Inválido', country_a: 'USA', country: 'Japan' } };
    const fetch = vi.fn().mockResolvedValue(ok([named, conflict, feature('Desconhecido')]));
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await search({ query: 'Museu', country: 'Japão' }, res);
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get('boundary.country')).toBe('JP');
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ features: [named], unidentifiedCountries: 2 }));
  });

  it('AC-TRANSPORTE-07: rejeita países desconhecidos e não consulta o provedor sem filtro válido', async () => {
    setupSearch();
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await search({ query: 'museu', city: 'Paris', country: 'França', countries: ['fr', 'desconhecido'] }, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.stringContaining('país') }));
    expect(fetch).not.toHaveBeenCalled();
    const empty = response();
    await search({ query: 'museu' }, empty);
    expect(empty.status).toHaveBeenCalledWith(400);
    expect(empty.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.stringContaining('Selecione um país') }));
    expect(fetch).not.toHaveBeenCalled();
  });

  it('AC-TRANSPORTE-07: informa erro do provedor em consultas com alias', async () => {
    vi.stubEnv('ORS_API_KEY', 'private');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
    getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 429 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [] }) }));
    const res = response();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'torre eiffel', countries: ['fr'] } }, res);
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.stringContaining('Limite') }));
  });

  it('consulta perfil a pé com chave apenas no servidor e informa limite do provedor', async () => {
    vi.stubEnv('ORS_API_KEY', 'private');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
    getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    const fetch = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'walking', coordinates: [[2.29, 48.85], [2.33, 48.86]] } }, res);
    expect(fetch.mock.calls[0][0]).toBe('https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson');
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('private');
    expect(res.status).toHaveBeenCalledWith(429);
  });
});
