import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TripChangeHistory from './TripChangeHistory.jsx';

afterEach(cleanup);

function clientWithPages(pages) {
  const range = vi.fn().mockImplementation(async (start) => pages[start] || { data: [], error: null });
  const query = { select: vi.fn(() => query), eq: vi.fn(() => query), order: vi.fn(() => query), range };
  return { from: vi.fn(() => query), query };
}

describe('histórico de alterações', () => {
  it('AC-HIST-01: mostra autor, resumo e horário em popover e fecha com Escape', async () => {
    const user = userEvent.setup();
    const supabase = clientWithPages({ 0: { data: [
      { version: 3, author_name: 'Marina', changed_at: '2027-01-02T12:00:00Z', changes: ['Hospedagens', 'Cronograma'] },
      { version: 2, author_name: '', changed_at: '2027-01-01T12:00:00Z', changes: ['Orçamento'] },
    ], error: null } });
    render(<TripChangeHistory supabase={supabase} tripId="trip-a" version={3} />);
    const trigger = await screen.findByRole('button', { name: 'Marina · última alteração' });
    await user.click(trigger);
    const popover = screen.getByRole('region', { name: 'Histórico de alterações' });
    expect(within(popover).getByText('Hospedagens, Cronograma')).toBeTruthy();
    expect(within(popover).getByText('Usuário sem nome')).toBeTruthy();
    expect(popover.querySelector('time').getAttribute('datetime')).toBe('2027-01-02T12:00:00Z');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Histórico de alterações' })).toBeNull();
  });

  it('AC-HIST-01 / UX-07: devolve o foco ao acionador ao dispensar o painel fora dele', async () => {
    const user = userEvent.setup();
    const supabase = clientWithPages({ 0: { data: [{ version: 1, author_name: 'Marina', changed_at: '2027-01-02T12:00:00Z', changes: ['Hospedagens'] }], error: null } });
    render(<TripChangeHistory supabase={supabase} tripId="trip-a" version={1} />);
    const trigger = await screen.findByRole('button', { name: 'Marina · última alteração' });
    await user.click(trigger);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Histórico de alterações' })));
    await user.click(document.body);
    expect(screen.queryByRole('region', { name: 'Histórico de alterações' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('AC-NOME-01: atualiza o histórico após edição do perfil e preserva fallback para autor ausente', async () => {
    const user = userEvent.setup();
    const supabase = clientWithPages({ 0: { data: [{ version: 1, author_name: null, changed_at: '2027-01-01T12:00:00Z', changes: ['Transportes'] }], error: null } });
    const { rerender } = render(<TripChangeHistory supabase={supabase} tripId="trip-a" version={1} profileRevision={0} />);
    await user.click(await screen.findByRole('button', { name: 'Usuário sem nome · última alteração' }));
    expect(screen.getByText('Usuário sem nome')).toBeTruthy();
    supabase.query.range.mockResolvedValueOnce({ data: [{ version: 1, author_name: 'Marina', changed_at: '2027-01-01T12:00:00Z', changes: ['Transportes'] }], error: null });
    rerender(<TripChangeHistory supabase={supabase} tripId="trip-a" version={1} profileRevision={1} />);
    expect(await screen.findByRole('button', { name: 'Marina · última alteração' })).toBeTruthy();
    expect(screen.getByText('Marina')).toBeTruthy();
  });

  it('AC-HIST-01: pagina histórico e atualiza o autor quando chega outra versão', async () => {
    const user = userEvent.setup();
    const entries = Array.from({ length: 21 }, (_, index) => ({
      version: 30 - index, author_name: `Pessoa ${index}`, changed_at: '2027-01-01T12:00:00Z', changes: ['Reservas'],
    }));
    const supabase = clientWithPages({ 0: { data: entries, error: null }, 20: { data: entries.slice(20), error: null } });
    const { rerender } = render(<TripChangeHistory supabase={supabase} tripId="trip-a" version={30} />);
    await user.click(await screen.findByRole('button', { name: 'Pessoa 0 · última alteração' }));
    const loadMore = screen.getByRole('button', { name: 'Carregar mais' });
    expect(loadMore.classList.contains('small-primary')).toBe(true);
    await user.click(loadMore);
    expect(await screen.findByText('Pessoa 20')).toBeTruthy();
    supabase.query.range.mockResolvedValueOnce({ data: [{ ...entries[0], version: 31, author_name: 'Nova autora' }], error: null });
    rerender(<TripChangeHistory supabase={supabase} tripId="trip-a" version={31} />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Nova autora · última alteração' })).toBeTruthy());
    expect(screen.getByRole('region', { name: 'Histórico de alterações' })).toBeTruthy();
  });

  it('AC-HIST-01: informa erro de leitura e permite tentar novamente', async () => {
    const user = userEvent.setup();
    const supabase = clientWithPages({ 0: { data: null, error: new Error('falha de rede') } });
    render(<TripChangeHistory supabase={supabase} tripId="trip-a" version={1} />);
    await user.click(await screen.findByRole('button', { name: 'Histórico de alterações' }));
    expect((await screen.findByRole('alert')).textContent).toContain('falha de rede');
    supabase.query.range.mockResolvedValueOnce({ data: [], error: null });
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Ainda não há alterações registradas.')).toBeTruthy();
  });

  it('AC-SCHEMA-01: explica schema de histórico ausente sem apresentar histórico vazio', async () => {
    const user = userEvent.setup();
    const supabase = clientWithPages({ 0: { data: null, error: { code: 'PGRST205', message: "Could not find the table 'public.trip_change_history' in the schema cache" } } });
    render(<TripChangeHistory supabase={supabase} tripId="trip-a" version={1} />);
    await user.click(await screen.findByRole('button', { name: 'Histórico de alterações' }));
    expect((await screen.findByRole('alert')).textContent).toContain('aplicar as migrations pendentes');
    expect(screen.queryByText('Ainda não há alterações registradas.')).toBeNull();
  });
});
