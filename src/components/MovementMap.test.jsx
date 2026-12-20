import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import MovementMap from './MovementMap.jsx';
import { getRoutePoints } from '../lib/routeService.js';

const polyline = vi.hoisted(() => vi.fn());
vi.mock('leaflet', () => {
  const layer = { on: () => layer, off: () => layer, addTo: () => layer, bindTooltip: () => layer };
  return { default: {
    map: () => ({ setView: vi.fn(), fitBounds: vi.fn(), remove: vi.fn() }),
    tileLayer: () => layer, marker: () => layer,
    polyline: (...args) => { polyline(...args); return layer; }, divIcon: vi.fn(),
  } };
});

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe('AC-TRANSPORTE-07: mapa de percursos locais', () => {
  it('mantém coordenadas apenas para pontos inalterados e na mesma ordem', () => {
    const points = getRoutePoints({
      from: 'Torre', to: 'Louvre', waypoints: ['Arco'],
      routePoints: [{ label: 'Torre', coordinates: [2.29, 48.85] }, { label: 'Outro', coordinates: [2.3, 48.8] }, { label: 'Louvre', coordinates: [2.33, 48.86] }],
    });
    expect(points.map((point) => point.coordinates)).toEqual([[2.29, 48.85], null, [2.33, 48.86]]);
  });

  it('calcula e desenha automaticamente a geometria retornada por todos os pontos', async () => {
    const geometry = [[2.29, 48.85], [2.3, 48.86], [2.33, 48.86], [2.35, 48.85]];
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [{ geometry: { type: 'LineString', coordinates: geometry }, properties: { summary: { distance: 7700, duration: 5580 } } }] }) });
    vi.stubGlobal('fetch', fetch);
    const base = { from: 'Torre', to: 'Notre-Dame', waypoints: ['Louvre'], mode: 'A pé', routePoints: [
      { label: 'Torre', coordinates: geometry[0] }, { label: 'Louvre', coordinates: geometry[2] }, { label: 'Notre-Dame', coordinates: geometry[3] },
    ] };
    const saveRoute = vi.fn();
    render(<MovementMap movement={base} token="token" enabled onSaveRoute={saveRoute} onEdit={() => {}} />);
    expect(await screen.findByText(/7.70 km · 93 min/)).toBeTruthy();
    expect(JSON.parse(fetch.mock.calls[0][1].body).coordinates).toEqual([geometry[0], geometry[2], geometry[3]]);
    await waitFor(() => expect(polyline).toHaveBeenCalledWith(geometry.map(([lng, lat]) => [lat, lng]), expect.any(Object)));
    expect(saveRoute).toHaveBeenCalledOnce();
    cleanup();
    render(<MovementMap movement={{ ...base, walkingRoute: saveRoute.mock.calls[0][0] }} token="token" enabled onSaveRoute={saveRoute} onEdit={() => {}} />);
    expect(screen.getByText(/7.70 km · 93 min/)).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('solicita edição de registros antigos sem coordenadas sem inventar trajeto', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const edit = vi.fn();
    render(<MovementMap movement={{ from: 'Torre', to: 'Louvre', mode: 'A pé' }} token="token" enabled onSaveRoute={() => {}} onEdit={edit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Editar e selecionar lugares' }));
    expect(edit).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
    expect(polyline).not.toHaveBeenCalled();
  });

  it('mostra erro e permite tentar novamente quando o serviço falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'Serviço indisponível' }) }));
    render(<MovementMap movement={{ from: 'A', to: 'B', mode: 'A pé', routePoints: [{ label: 'A', coordinates: [2, 48] }, { label: 'B', coordinates: [3, 48] }] }} token="token" enabled onSaveRoute={() => {}} onEdit={() => {}} />);
    expect((await screen.findByRole('alert')).textContent).toContain('Serviço indisponível');
    expect(screen.getByRole('button', { name: 'Tentar calcular novamente' })).toBeTruthy();
    expect(polyline).not.toHaveBeenCalled();
  });
});
