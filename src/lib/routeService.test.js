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

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe('AC-TRANSPORTE-07: acesso ao serviço de rotas', () => {
  it('AC-TRANSPORTE-07: reconhece aliases exatos sem distinguir caixa ou acentos', () => {
    expect(getCanonicalPlaceQuery('  PALÁCIO DE BUCKINGHAM  ')).toBe('Buckingham Palace, London, United Kingdom');
    expect(getCanonicalPlaceQuery('scalinata di trinità dei monti')).toBe('Spanish Steps, Rome, Italy');
    expect(getCanonicalPlaceQuery('LUGANO SUÍÇA')).toBe('Lugano, Switzerland');
    expect(getCanonicalPlaceQuery('Notre-Dame')).toBe('Notre-Dame Cathedral, Paris, France');
    expect(getCanonicalPlaceQuery('torre eiffel paris')).toBe('Eiffel Tower, Paris, France');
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
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'geocode', query: 'Torre Eiffel, Paris' } }, res);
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
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'Torre' } }, res);
    expect(fetch.mock.calls[0][0]).toContain('https://api.heigit.org/pelias/v1/autocomplete?');
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('AC-TRANSPORTE-07: consulta o alias canônico e a busca original sem duplicar resultados', async () => {
    vi.stubEnv('ORS_API_KEY', 'private');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
    getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    const feature = { properties: { label: 'Tour Eiffel, Paris, France' }, geometry: { coordinates: [2.29, 48.85] } };
    const other = { properties: { label: 'Torre Eiffel, Bolivia' }, geometry: { coordinates: [-65, -19] } };
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [feature] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [feature, other] }) });
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'torre eiffel', city: 'Paris' } }, res);
    const first = new URL(fetch.mock.calls[0][0]);
    expect(first.pathname).toBe('/pelias/v1/search');
    expect(first.searchParams.get('text')).toBe('Eiffel Tower, Paris, France');
    expect(new URL(fetch.mock.calls[1][0]).searchParams.get('text')).toBe('torre eiffel');
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ features: [feature, other] }));
  });

  it('AC-TRANSPORTE-07: usa resultados originais se a consulta canônica não retornar locais', async () => {
    vi.stubEnv('ORS_API_KEY', 'private');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public');
    getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    const feature = { properties: { label: 'Notre-Dame, Paris' }, geometry: { coordinates: [2.35, 48.85] } };
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [feature] }) });
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'notre-dame', city: 'Paris' } }, res);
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
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'museu da torre', city: 'Paris' } }, response());
    const first = new URL(fetch.mock.calls[0][0]);
    expect(first.pathname).toBe('/pelias/v1/search');
    expect(first.searchParams.get('text')).toBe('museu da torre Paris');
    expect(new URL(fetch.mock.calls[1][0]).searchParams.get('text')).toBe('museu da torre');
    fetch.mockClear();
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'torre eiffel à noite' } }, response());
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get('text')).toBe('torre eiffel à noite');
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
    await handler({ method: 'POST', headers: { authorization: 'Bearer session' }, body: { operation: 'autocomplete', query: 'torre eiffel' } }, res);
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
