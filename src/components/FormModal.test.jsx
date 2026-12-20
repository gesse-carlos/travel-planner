import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import FormModal from './FormModal.jsx';

afterEach(cleanup);

describe('AC-TRANSPORTE-07: edição de pontos', () => {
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
