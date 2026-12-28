import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/maps-link.js';
import { getGoogleMapsUrl, importGoogleMapsRoute, parseGoogleMapsRoute } from '../features/transport/import/googleMapsRoute.js';

const example = 'https://www.google.com/maps/dir/Torre+Eiffel,+Paris/Arco+do+Triunfo,+Paris/Place+de+la+Concorde,+Paris/Museu+do+Louvre,+Paris/Catedral+de+Notre-Dame,+Paris/@48.86,2.31,14z/data=!4m32';
const expected = ['Torre Eiffel, Paris', 'Arco do Triunfo, Paris', 'Place de la Concorde, Paris', 'Museu do Louvre, Paris', 'Catedral de Notre-Dame, Paris'];

function response() {
  return { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
}

afterEach(() => vi.unstubAllGlobals());

describe('AC-TRANSPORTE-07: links do Google Maps', () => {
  it('extrai pontos ordenados de links longos e do formato de parâmetros', () => {
    expect(parseGoogleMapsRoute(example)).toEqual(expected);
    expect(parseGoogleMapsRoute('https://www.google.com/maps/dir/?api=1&origin=Casa&waypoints=Arco%7CLouvre&destination=Hotel')).toEqual(['Casa', 'Arco', 'Louvre', 'Hotel']);
    expect(parseGoogleMapsRoute('https://www.google.com.br/maps/dir/Casa/Hotel')).toEqual(['Casa', 'Hotel']);
    expect(parseGoogleMapsRoute('https://www.google.com/maps/dir//Hotel')).toBeNull();
    expect(parseGoogleMapsRoute('https://www.google.com/maps/place/Paris')).toBeNull();
  });

  it('rejeita hosts, credenciais e protocolos não autorizados', () => {
    for (const url of ['http://maps.app.goo.gl/abc', 'https://maps.app.goo.gl.evil.test/abc', 'https://evil@maps.app.goo.gl/abc', 'https://maps.app.goo.gl:444/abc']) {
      expect(getGoogleMapsUrl(url)).toBeNull();
    }
  });

  it('expande o link curto sem seguir redirecionamentos', async () => {
    const fetch = vi.fn().mockResolvedValue({ status: 302, headers: new Headers({ location: example }) });
    vi.stubGlobal('fetch', fetch);
    const res = response();
    await handler({ method: 'POST', body: { url: 'https://maps.app.goo.gl/PTMApeDDLL8pPeud6' } }, res);
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: 'HEAD', redirect: 'manual' });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ points: expected });
  });

  it('não requisita hosts arbitrários nem segue redirecionamentos externos', async () => {
    const fetch = vi.fn().mockResolvedValue({ status: 302, headers: new Headers({ location: 'https://evil.test/maps/dir/A/B' }) });
    vi.stubGlobal('fetch', fetch);
    const rejected = response();
    await handler({ method: 'POST', body: { url: 'https://127.0.0.1/' } }, rejected);
    expect(rejected.status).toHaveBeenCalledWith(400);
    expect(fetch).not.toHaveBeenCalled();
    const res = response();
    await handler({ method: 'POST', body: { url: 'https://maps.app.goo.gl/abc' } }, res);
    expect(fetch).toHaveBeenCalledOnce();
    expect(res.status).toHaveBeenCalledWith(422);
  });

  it('informa falha e permite preenchimento manual', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'Preencha os pontos manualmente.' }) }));
    await expect(importGoogleMapsRoute('https://maps.app.goo.gl/abc')).rejects.toThrow('Preencha os pontos manualmente.');
    await expect(importGoogleMapsRoute('https://www.google.com/maps/place/Paris')).rejects.toThrow('Preencha os pontos manualmente.');
  });
});
