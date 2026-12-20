import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import FormModal from './FormModal.jsx';

afterEach(cleanup);

describe('AC-TRANSPORTE-07: edição de pontos', () => {
  it('AC-TRANSPORTE-07: envia o contexto da viagem em origem, parada e destino', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [] }) });
    vi.stubGlobal('fetch', fetch);
    const modal = {
      kind: 'localMovement', title: 'Editar', item: { country: 'Itália', city: 'Milão', from: '', to: '', waypoints: [''] },
      tripCountries: ['it', 'ch'], fields: [{ name: 'from', label: 'Origem' }, { name: 'to', label: 'Destino' }],
    };
    try {
      render(<FormModal modal={modal} routeToken="token" onSave={() => {}} onClose={() => {}} />);
      fireEvent.click(screen.getByRole('checkbox', { name: /Buscar lugares/ }));
      for (const [index, label] of ['Origem', 'Parada 1', 'Destino'].entries()) {
        const input = screen.getByRole('combobox', { name: label });
        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: `Local ${index}` } });
        await waitFor(() => expect(fetch).toHaveBeenCalledTimes(index + 1));
        expect(JSON.parse(fetch.mock.calls[index][1].body)).toEqual(expect.objectContaining({
          city: 'Milão', country: 'Itália', countries: ['it', 'ch'],
        }));
        fireEvent.blur(input);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('mantém coordenadas ao reordenar e invalida apenas o ponto alterado', async () => {
    const save = vi.fn();
    const points = [
      { label: 'Torre', coordinates: [2.29, 48.85] },
      { label: 'Arco', coordinates: [2.3, 48.87] },
      { label: 'Louvre', coordinates: [2.33, 48.86] },
      { label: 'Notre-Dame', coordinates: [2.35, 48.85] },
    ];
    const modal = {
      kind: 'localMovement', title: 'Editar', item: { from: 'Torre', to: 'Notre-Dame', waypoints: ['Arco', 'Louvre'], routePoints: points },
      fields: [{ name: 'from', label: 'Origem' }, { name: 'to', label: 'Destino' }],
    };
    render(<FormModal modal={modal} onSave={save} onClose={() => {}} />);
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Subir parada 2' }));
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Destino' }), { target: { value: 'Outro destino' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({
      waypoints: ['Louvre', 'Arco'],
      routePoints: [points[0], points[2], points[1], { label: 'Outro destino', coordinates: null }],
      walkingRoute: null,
    }));
  });
});
