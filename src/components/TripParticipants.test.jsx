import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ParticipantsList from './TripParticipants.jsx';
import { useTripParticipants } from '../trip/hooks/useTripParticipants.js';

afterEach(cleanup);

function TripParticipants({ supabase, tripId, version, localTravelers }) {
  const query = useTripParticipants(supabase, tripId, version);
  return <ParticipantsList query={query} tripId={tripId} localTravelers={localTravelers} />;
}

function client(result) {
  return {
    rpc: vi.fn().mockResolvedValue(result),
    storage: { from: vi.fn(() => ({ getPublicUrl: (path) => ({ data: { publicUrl: `https://example.test/${path}` } }) })) },
  };
}

describe('viajantes da viagem', () => {
  it('AC-VIAJANTES-01: não repete a consulta quando apenas a versão do documento muda', async () => {
    const supabase = client({ data: [{ user_id: 'owner', display_name: 'Ana', icon: null, photo_path: null }], error: null });
    const { rerender } = render(<TripParticipants supabase={supabase} tripId="trip" version={1} localTravelers={[]} />);
    await screen.findByRole('button', { name: '1 viajante' });
    rerender(<TripParticipants supabase={supabase} tripId="trip" version={2} localTravelers={[]} />);
    await waitFor(() => expect(supabase.rpc).toHaveBeenCalledTimes(1));
  });

  it('AC-VIAJANTES-01: conta e lista membros com ícone, foto e fallback', async () => {
    const user = userEvent.setup();
    const supabase = client({ data: [
      { user_id: 'owner', display_name: 'Ana', icon: 'heart', photo_path: null },
      { user_id: 'member', display_name: 'Bia', icon: null, photo_path: 'member/photo.png' },
    ], error: null });
    render(<TripParticipants supabase={supabase} tripId="trip" version={1} localTravelers={[]} />);
    const trigger = await screen.findByRole('button', { name: '2 viajantes' });
    await user.click(trigger);
    const popover = await screen.findByRole('region', { name: 'Viajantes da viagem' });
    expect(await within(popover).findByText('Ana')).toBeTruthy();
    expect(within(popover).getByText('Bia')).toBeTruthy();
    expect(popover.querySelector('svg')).toBeTruthy();
    expect(popover.querySelector('img').getAttribute('src')).toBe('https://example.test/member/photo.png');
    expect(supabase.rpc).toHaveBeenCalledWith('get_trip_participants', { p_trip_id: 'trip' });
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Viajantes da viagem' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('AC-VIAJANTES-01 / UX-07: devolve o foco ao acionador ao dispensar o painel fora dele', async () => {
    const user = userEvent.setup();
    const supabase = client({ data: [{ user_id: 'owner', display_name: 'Ana', icon: null, photo_path: null }], error: null });
    render(<TripParticipants supabase={supabase} tripId="trip" version={1} localTravelers={[]} />);
    const trigger = await screen.findByRole('button', { name: '1 viajante' });
    await user.click(trigger);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Viajantes da viagem' })));
    await user.click(document.body);
    expect(screen.queryByRole('region', { name: 'Viajantes da viagem' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('AC-VIAJANTES-01: informa erro em vez de zero e permite recuperação', async () => {
    const user = userEvent.setup();
    const supabase = client({ data: null, error: { message: 'Acesso negado' } });
    render(<TripParticipants supabase={supabase} tripId="trip" version={1} localTravelers={[]} />);
    await user.click(await screen.findByRole('button', { name: 'Viajantes indisponíveis' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Acesso negado');
    expect(screen.queryByText('0 viajantes')).toBeNull();
    supabase.rpc.mockResolvedValue({ data: [{ user_id: 'a', display_name: 'Usuário sem nome' }], error: null });
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Usuário sem nome')).toBeTruthy();
    expect(screen.getByRole('button', { name: '1 viajante' })).toBeTruthy();
  });

  it('AC-VIAJANTES-01: exibe estado vazio local e não consulta a nuvem', async () => {
    const user = userEvent.setup();
    const supabase = client({ data: [], error: null });
    render(<TripParticipants supabase={supabase} localTravelers={[]} />);
    await user.click(screen.getByRole('button', { name: '0 viajantes' }));
    expect(screen.getByText('Nenhum viajante encontrado.')).toBeTruthy();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it('AC-VIAJANTES-01: mostra carregamento e descarta resultado de viagem anterior', async () => {
    let resolveOld;
    const supabase = client({ data: [], error: null });
    supabase.rpc.mockImplementation((_name, { p_trip_id }) => {
      if (p_trip_id === 'old') return new Promise((resolve) => { resolveOld = resolve; });
      return Promise.resolve({ data: [{ user_id: 'new', display_name: 'Nova pessoa' }], error: null });
    });
    const { rerender } = render(<TripParticipants supabase={supabase} tripId="old" version={1} localTravelers={[]} />);
    expect(screen.getByRole('button', { name: 'Carregando viajantes...' })).toBeTruthy();
    rerender(<TripParticipants supabase={supabase} tripId="new" version={1} localTravelers={[]} />);
    expect(await screen.findByRole('button', { name: '1 viajante' })).toBeTruthy();
    resolveOld({ data: [], error: null });
    await userEvent.setup().click(screen.getByRole('button', { name: '1 viajante' }));
    expect(await screen.findByText('Nova pessoa')).toBeTruthy();
  });
});
