import React, { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import RoutePointInput from './RoutePointInput.jsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function Example({ enabled, city, country, countries }) {
  const [point, setPoint] = useState({ label: '', coordinates: null });
  return <><RoutePointInput label="Origem" point={point} onChange={setPoint} enabled={enabled} token="token" city={city} country={country} countries={countries} /><output>{JSON.stringify(point.coordinates)}</output></>;
}

describe('AC-TRANSPORTE-07: busca de pontos no formulário', () => {
  it('busca após consentimento e seleção guarda coordenadas; edição as invalida', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [{ properties: { label: 'Torre Eiffel, Paris' }, geometry: { coordinates: [2.29, 48.85] } }] }) });
    vi.stubGlobal('fetch', fetch);
    const { rerender } = render(<Example enabled={false} />);
    const input = screen.getByRole('combobox', { name: /Origem/ });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'Torre' } });
    expect(fetch).not.toHaveBeenCalled();
    rerender(<Example enabled />);
    fireEvent.click(await screen.findByRole('option', { name: 'Torre Eiffel, Paris' }));
    expect(screen.getByText('[2.29,48.85]')).toBeTruthy();
    fireEvent.change(input, { target: { value: 'Outra torre' } });
    expect(screen.getByText('null')).toBeTruthy();
  });

  it('ignora respostas de uma busca anterior depois que o texto muda', async () => {
    let resolveFirst;
    const fetch = vi.fn()
      .mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve; }))
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [{ properties: { label: 'Louvre, Paris' }, geometry: { coordinates: [2.33, 48.86] } }] }) });
    vi.stubGlobal('fetch', fetch);
    render(<Example enabled />);
    const input = screen.getByRole('combobox', { name: /Origem/ });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'Torre' } });
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    fireEvent.change(input, { target: { value: 'Louvre' } });
    expect(await screen.findByRole('option', { name: 'Louvre, Paris' })).toBeTruthy();
    await act(async () => resolveFirst({ ok: true, json: async () => ({ features: [{ properties: { label: 'Torre, Paris' }, geometry: { coordinates: [2.29, 48.85] } }] }) }));
    expect(screen.queryByRole('option', { name: 'Torre, Paris' })).toBeNull();
    expect(screen.getByRole('option', { name: 'Louvre, Paris' })).toBeTruthy();
  });

  it('AC-TRANSPORTE-07: envia cidade e países após o consentimento e avisa sobre resultados sem país', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [], unidentifiedCountries: 1 }) });
    vi.stubGlobal('fetch', fetch);
    render(<Example enabled city="Paris" country="França" countries={['uk', 'fr', 'ch']} />);
    const input = screen.getByRole('combobox', { name: /Origem/ });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'notre-dame' } });
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ operation: 'autocomplete', query: 'notre-dame', city: 'Paris', country: 'França', countries: ['uk', 'fr', 'ch'] });
    expect(await screen.findByText(/Resultados sem país identificável foram omitidos/)).toBeTruthy();
  });
});
