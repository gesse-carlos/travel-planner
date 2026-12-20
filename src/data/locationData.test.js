import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('catálogo de localidades', () => {
  it('AC-CRONO-09 / AC-HOSPEDAGEM-04: usa catálogo local por código e reaproveita a consulta', async () => {
    const data = JSON.parse(readFileSync('public/european-cities.json', 'utf8'));
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => data });
    vi.stubGlobal('fetch', fetch);
    const { ensureEuropeanLocations } = await import('./locationData.js');

    const [first, second] = await Promise.all([ensureEuropeanLocations(), ensureEuropeanLocations()]);
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0][0]).toBe('/european-cities.json');
    expect(first).toBe(second);
    expect(first.countries.some((country) => country.code === 'af')).toBe(false);
    expect(first.cities.fr).toContain('Lille');
    expect(first.cities.pt).toContain('Lisboa');
    expect(first.cities.uk).toEqual(first.cities.gb);
    expect(first.countries.every((country) => first.cities[country.code]?.length > 0)).toBe(true);
  });

  it('AC-CRONO-09 / AC-HOSPEDAGEM-04: recusa resposta inválida e permite nova tentativa após falha', async () => {
    const data = JSON.parse(readFileSync('public/european-cities.json', 'utf8'));
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: false }) })
      .mockResolvedValueOnce({ ok: true, json: async () => data });
    vi.stubGlobal('fetch', fetch);
    const { ensureEuropeanLocations } = await import('./locationData.js');

    await expect(ensureEuropeanLocations()).rejects.toThrow('indisponível');
    await expect(ensureEuropeanLocations()).rejects.toThrow('inválido');
    await expect(ensureEuropeanLocations()).resolves.toMatchObject({ cities: { fr: expect.arrayContaining(['Lille']) } });
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
