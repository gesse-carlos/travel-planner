import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import FormModal from './FormModal.jsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('AC-DIALOGO-01: preserva o formulário durante a gravação e permite Escape após falha', async () => {
  const modal = { kind: 'activity', title: 'Editar lugar', fields: [{ name: 'name', label: 'Nome' }] };
  const close = vi.fn();
  let fail;
  const save = () => new Promise((_, reject) => { fail = reject; });
  render(<FormModal modal={modal} onSave={save} onClose={close} />);
  const dialog = screen.getByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Adicionar' }));
  fireEvent.keyDown(dialog, { key: 'Escape' });
  fireEvent.mouseDown(dialog.parentElement);
  expect(close).not.toHaveBeenCalled();
  fail(new Error('Falha ao salvar'));
  expect((await screen.findByRole('alert')).textContent).toBe('Falha ao salvar');
  fireEvent.keyDown(dialog, { key: 'Escape' });
  expect(close).toHaveBeenCalledOnce();
});

describe('AC-TRANSPORTE-07: edição de pontos', () => {
  it('AC-HOSPEDAGEM-04 / AC-TRANSPORTE-03: atualiza cidades do deslocamento sem perder seleção ou opção personalizada', () => {
    const modal = {
      kind: 'localMovement',
      title: 'Adicionar',
      initialValues: { country: 'Portugal', city: 'Lisboa' },
      fields: [
        { name: 'country', label: 'País', type: 'select', options: (_, locations) => locations.countries.map(({ name }) => name) },
        { name: 'city', label: 'Cidade', type: 'select', options: (_, locations) => locations.cities.pt },
      ],
    };
    const initial = { countries: [{ code: 'pt', name: 'Portugal' }], cities: { pt: ['Lisboa'] } };
    const { rerender } = render(<FormModal modal={modal} locations={initial} onSave={() => {}} onClose={() => {}} />);
    const updated = { ...initial, cities: { pt: ['Lisboa', 'Sintra'] } };
    rerender(<FormModal modal={modal} locations={updated} onSave={() => {}} onClose={() => {}} />);
    expect(screen.getByLabelText('Cidade').value).toBe('Lisboa');
    expect(screen.getByRole('option', { name: 'Sintra' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: '__custom__' } });
    expect(screen.getByLabelText('Outra cidade')).toBeTruthy();
  });

  it('AC-TRANSPORTE-07: importa pontos, permite revisão e preserva o link', async () => {
    const save = vi.fn();
    const modal = {
      kind: 'localMovement', title: 'Adicionar',
      fields: [{ name: 'mapsUrl', label: 'Link do Maps', type: 'url' }, { name: 'from', label: 'Origem' }, { name: 'to', label: 'Destino' }],
    };
    render(<FormModal modal={modal} onSave={save} onClose={() => {}} />);
    const url = 'https://www.google.com/maps/dir/Torre/Arco/Louvre';
    fireEvent.change(screen.getByLabelText('Link do Maps'), { target: { value: url } });
    await waitFor(() => expect(screen.getByLabelText('Origem').value).toBe('Torre'));
    expect(screen.getByLabelText('Parada 1').value).toBe('Arco');
    expect(screen.getByLabelText('Destino').value).toBe('Louvre');
    fireEvent.change(screen.getByLabelText('Parada 1'), { target: { value: 'Arco revisado' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ mapsUrl: url, from: 'Torre', to: 'Louvre', waypoints: ['Arco revisado'] }));
  });

  it('não substitui pontos já preenchidos sem ação explícita', async () => {
    const modal = { kind: 'localMovement', title: 'Editar', item: { from: 'Casa', to: 'Hotel' },
      fields: [{ name: 'mapsUrl', label: 'Link do Maps' }, { name: 'from', label: 'Origem' }, { name: 'to', label: 'Destino' }] };
    render(<FormModal modal={modal} onSave={() => {}} onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText('Link do Maps'), { target: { value: 'https://www.google.com/maps/dir/A/B' } });
    await screen.findByRole('button', { name: 'Usar locais identificados' });
    expect(screen.getByLabelText('Origem').value).toBe('Casa');
    fireEvent.click(screen.getByRole('button', { name: 'Usar locais identificados' }));
    expect(screen.getByLabelText('Origem').value).toBe('A');
  });

  it('mantém o link e aceita pontos manuais quando a consulta falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Serviço indisponível. Preencha os pontos manualmente.')));
    const save = vi.fn();
    const modal = { kind: 'localMovement', title: 'Adicionar',
      fields: [{ name: 'mapsUrl', label: 'Link do Maps' }, { name: 'from', label: 'Origem' }, { name: 'to', label: 'Destino' }] };
    render(<FormModal modal={modal} onSave={save} onClose={() => {}} />);
    const url = 'https://maps.app.goo.gl/abc';
    fireEvent.change(screen.getByLabelText('Link do Maps'), { target: { value: url } });
    expect(await screen.findByText(/Preencha os pontos manualmente/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Origem'), { target: { value: 'Casa' } });
    fireEvent.change(screen.getByLabelText('Destino'), { target: { value: 'Hotel' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ mapsUrl: url, from: 'Casa', to: 'Hotel' }));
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
    fireEvent.change(within(dialog).getByLabelText('Destino'), { target: { value: 'Outro destino' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({
      waypoints: ['Louvre', 'Arco'],
      routePoints: [points[0], points[2], points[1], { label: 'Outro destino', coordinates: null }],
      walkingRoute: null,
    }));
  });
});

describe('AC-ORCAMENTO-07: seleção de viajantes', () => {
  it('exibe participantes reais e preserva Compartilhado quando a consulta falha', () => {
    const retry = vi.fn();
    const modal = {
      kind: 'budget',
      title: 'Editar custo',
      item: { travelerSelection: 'member:removed-user', currency: 'BRL' },
      fields: [{ name: 'travelerSelection', label: 'Viajante', type: 'select', required: true }],
    };
    render(<FormModal
      modal={modal}
      onSave={() => {}}
      onClose={() => {}}
      budgetSharedTrip
      budgetMemberStatus="error"
      budgetMemberError="Não foi possível carregar os viajantes da viagem."
      budgetTravelerOptions={[
        { value: 'member:removed-user', label: 'Ana (membro não verificado)', disabled: true },
        { value: 'member:current-user', label: 'Bia' },
        { value: 'shared', label: 'Compartilhado' },
      ]}
      onRetryBudgetMembers={retry}
    />);

    const traveler = screen.getByLabelText(/Viajante/);
    expect(traveler.value).toBe('member:removed-user');
    expect(screen.getByRole('option', { name: 'Bia' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Compartilhado' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Ana (membro não verificado)' }).disabled).toBe(true);
    expect(screen.getByRole('alert').textContent).toContain('Não foi possível carregar os viajantes');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar carregar participantes novamente' }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
