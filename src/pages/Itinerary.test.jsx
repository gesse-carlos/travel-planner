import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach } from 'vitest';
import Itinerary from './Itinerary.jsx';

const makeState = (startDate, activities = []) => ({
  trip: { startDate, totalDays: 5 },
  stops: [],
  activities,
  stays: [],
  localMovements: [],
  dayNotes: {},
});
const renderItinerary = (state, onAdd = vi.fn(), tripIdentity = 'local') => render(
  <Itinerary
    state={state}
    tripIdentity={tripIdentity}
    onAdd={onAdd}
    onEdit={vi.fn()}
    onDelete={vi.fn()}
    onMove={vi.fn()}
    onNoteChange={vi.fn()}
    onPlanMovement={vi.fn()}
  />,
);

describe('roteiro diário', () => {
  afterEach(cleanup);

  it('AC-ROTEIRO-01: seleciona o primeiro dia do mês ao navegar e adiciona a atividade na data visível', async () => {
    const onAdd = vi.fn();
    const user = userEvent.setup();
    renderItinerary(makeState('2027-11-26'), onAdd);

    await user.click(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(screen.getByRole('heading', { name: /dezembro de 2027/i })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Adicionar atividade' }));

    expect(onAdd).toHaveBeenCalledWith('2027-12-01', '');
  });

  it('AC-ROTEIRO-01 AC-TRANSPORTE-03: invalida mês e dia selecionados ao trocar a viagem', async () => {
    const first = makeState('2027-11-26');
    const onAdd = vi.fn();
    const view = renderItinerary(first, onAdd, 'trip-a');
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Próximo mês' }));
    view.rerender(<Itinerary
      state={makeState('2028-02-10')}
      tripIdentity="trip-b"
      onAdd={onAdd}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      onMove={vi.fn()}
      onNoteChange={vi.fn()}
      onPlanMovement={vi.fn()}
    />);

    await waitFor(() => expect(screen.getByRole('heading', { name: /fevereiro de 2028/i })).toBeTruthy());
    await user.click(screen.getByRole('button', { name: 'Adicionar atividade' }));
    expect(onAdd).toHaveBeenCalledWith('2028-02-10', '');
  });

  it('AC-ROTEIRO-01 UX-03: expõe data completa, seleção e atividades para dias iguais em meses diferentes', async () => {
    const user = userEvent.setup();
    renderItinerary({
      ...makeState('2027-11-26'),
      trip: { startDate: '2027-11-26', totalDays: 40 },
      activities: [{ id: 'activity-1', name: 'Museu', date: '2027-11-26' }],
    });

    const novemberDay = screen.getByRole('button', { name: /26 de novembro de 2027.*selecionado.*1 atividade/i });
    expect(novemberDay.getAttribute('aria-pressed')).toBe('true');

    await user.click(screen.getByRole('button', { name: 'Próximo mês' }));
    const decemberDay = screen.getByRole('button', { name: /26 de dezembro de 2027.*não selecionado.*sem atividades/i });
    expect(decemberDay.getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByRole('button', { name: /26 de novembro de 2027/i })).toBeNull();
  });
});
