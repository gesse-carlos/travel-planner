import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import MovementMap, { getRoutePoints } from './MovementMap.jsx';

vi.mock('leaflet', () => {
  const layer = { on: () => layer, off: () => layer, addTo: () => layer, bindTooltip: () => layer };
  return { default: {
    map: () => ({ setView: vi.fn(), fitBounds: vi.fn(), remove: vi.fn() }),
    tileLayer: () => layer, marker: () => layer, polyline: () => layer, divIcon: vi.fn(),
  } };
});

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('AC-TRANSPORTE-07: mapa de percursos locais', () => {
  it('mantém coordenadas apenas para pontos inalterados e na mesma ordem', () => {
    const points = getRoutePoints({
      from: 'Torre', to: 'Louvre', waypoints: ['Arco'],
      routePoints: [{ label: 'Torre', coordinates: [2.29, 48.85] }, { label: 'Outro', coordinates: [2.3, 48.8] }, { label: 'Louvre', coordinates: [2.33, 48.86] }],
    });
    expect(points.map((point) => point.coordinates)).toEqual([[2.29, 48.85], null, [2.33, 48.86]]);
  });

  it('exige escolha de localização e mostra apenas rota retornada pelo serviço', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [{ properties: { label: 'Torre Eiffel, Paris' }, geometry: { coordinates: [2.29, 48.85] } }] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [{ geometry: { type: 'LineString', coordinates: [[2.29, 48.85], [2.3, 48.86], [2.33, 48.86]] }, properties: { summary: { distance: 7700, duration: 5580 } } }] }) });
    vi.stubGlobal('fetch', fetch);
    const base = { from: 'Torre', to: 'Louvre', mode: 'A pé', city: 'Paris', routePoints: [{ label: 'Torre', coordinates: null }, { label: 'Louvre', coordinates: [2.33, 48.86] }] };
    const update = vi.fn();
    const saveRoute = vi.fn();
    const { rerender } = render(<MovementMap movement={base} token="token" enabled onEnable={() => {}} onUpdatePoints={update} onSaveRoute={saveRoute} />);
    expect(screen.getByRole('button', { name: 'Calcular percurso a pé' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Localizar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Torre Eiffel, Paris' }));
    expect(update).toHaveBeenCalledWith([{ label: 'Torre', coordinates: [2.29, 48.85] }, { label: 'Louvre', coordinates: [2.33, 48.86] }]);
    const located = { ...base, routePoints: update.mock.calls[0][0] };
    rerender(<MovementMap movement={located} token="token" enabled onEnable={() => {}} onUpdatePoints={update} onSaveRoute={saveRoute} />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Calcular percurso a pé' }).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'Calcular percurso a pé' }));
    expect(await screen.findByText(/7.70 km · 93 min/)).toBeTruthy();
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ operation: 'walking', coordinates: [[2.29, 48.85], [2.33, 48.86]] });
    expect(saveRoute).toHaveBeenCalledOnce();
    cleanup();
    render(<MovementMap movement={{ ...located, walkingRoute: saveRoute.mock.calls[0][0] }} token="token" enabled onEnable={() => {}} onUpdatePoints={update} onSaveRoute={saveRoute} />);
    expect(screen.getByText(/7.70 km · 93 min/)).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('informa falha de geocodificação sem desenhar rota', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [] }) }));
    render(<MovementMap movement={{ from: 'Endereço desconhecido', to: 'Outro', mode: 'A pé' }} token="token" enabled onEnable={() => {}} onUpdatePoints={() => {}} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Localizar' })[0]);
    expect((await screen.findByRole('alert')).textContent).toContain('Nenhum resultado');
    expect(screen.queryByText(/Estimativa openrouteservice/)).toBeNull();
  });
});
