import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { render, within } from '@testing-library/react';
import TripPrintDocument from './TripPrintDocument.jsx';
import { createEmptyTripState } from '../data/trip.js';
import { getStopDateRanges, sortStopsByDate } from '../lib/stops.js';

describe('documento de impressão', () => {
  it('AC-CRONO-10 / AC-PDF-04: inclui o trecho informado no cronograma impresso', () => {
    const state = createEmptyTripState('Viagem de teste');
    state.stops = [{
      id: 'flight',
      name: 'Voo de volta',
      country: 'flight',
      type: 'flight',
      segment: 'FCO → GIG',
      days: 1,
      startDate: '2027-05-01',
      endDate: '2027-05-02',
    }];
    const stopDates = sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate));
    const { container } = render(<TripPrintDocument state={state} stopDates={stopDates} tripEnd="2027-05-02" />);
    expect(within(container).getByText('FCO → GIG')).toBeTruthy();
  });

  it('AC-CRONO-12 / AC-PDF-02 / COR-04-D06: mantém voos legados sem dias e remove a frase contraditória', () => {
    const state = createEmptyTripState('Viagem de teste');
    state.stops = [{
      id: 'flight', name: 'Voo de ida', type: 'flight', days: 3,
      startDate: '2027-05-01', endDate: '2027-05-02',
    }];
    const stopDates = sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate));
    const { container } = render(<TripPrintDocument state={state} stopDates={stopDates} tripEnd="2027-05-02" />);
    const doc = within(container);
    expect(doc.getByText('partida → chegada, sem dias alocados')).toBeTruthy();
    expect(doc.getByText(/01 de mai de 2027.*02 de mai de 2027/)).toBeTruthy();
    expect(doc.queryByText(/3 dias/)).toBeNull();
    expect(doc.queryByText(/podem ocupar um único dia alocado/)).toBeNull();
    expect(doc.getByText('Datas de destinos incluem início e fim; voos mostram somente partida e chegada.')).toBeTruthy();
  });

  it('AC-PDF-04 / COR-04-D06: imprime trecho, legenda e deslocamento preferencial uma única vez', () => {
    const state = createEmptyTripState('Viagem de teste');
    state.stops = [{ id: 'flight', name: 'Voo de ida', type: 'flight', segment: 'GIG → FCO', days: 4, startDate: '2027-05-01', endDate: '2027-05-02' }];
    state.localMovements = [
      { id: 'preferred', routeKey: 'hotel-station', from: 'Hotel', to: 'Estação', mode: 'Metrô', preferred: true },
      { id: 'legacy', routeKey: 'hotel-station', from: 'Hotel', to: 'Estação', mode: 'Táxi', preferred: false },
    ];
    const stopDates = sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate));
    const { container } = render(<TripPrintDocument state={state} stopDates={stopDates} tripEnd="2027-05-02" />);
    const doc = within(container);
    expect(doc.getByText('GIG → FCO')).toBeTruthy();
    expect(doc.getAllByText('partida → chegada, sem dias alocados')).toHaveLength(1);
    expect(doc.getByText('Metrô')).toBeTruthy();
    expect(doc.queryByText('Táxi')).toBeNull();
  });

  it('AC-TRANSPORTE-09 / AC-PDF-03: imprime somente o deslocamento local preferencial', () => {
    const state = createEmptyTripState('Viagem de teste');
    state.localMovements = [
      { id: 'walk', routeKey: 'hotel-museum', from: 'Hotel', to: 'Museu', mode: 'A pé', preferred: true },
      { id: 'bus', routeKey: 'hotel-museum', from: 'Hotel', to: 'Museu', mode: 'Ônibus', preferred: false },
    ];
    const { container } = render(<TripPrintDocument state={state} stopDates={[]} tripEnd={state.trip.startDate} />);
    const doc = within(container);
    expect(doc.getByRole('heading', { name: 'Deslocamentos locais' })).toBeTruthy();
    expect(doc.getByText('A pé')).toBeTruthy();
    expect(doc.queryByText('Ônibus')).toBeNull();
  });

  it('AC-PDF-02: apresenta etapas, datas e duração sem controles editáveis', () => {
    const state = createEmptyTripState('Viagem de teste');
    state.trip = { ...state.trip, startDate: '2027-05-01', totalDays: 4, travelers: ['Ana'] };
    state.stops = [
      { id: 'a', name: 'Voo de ida', city: 'Brasil a Lisboa', type: 'flight', days: 1, startDate: '2027-05-01', endDate: '2027-05-02' },
      { id: 'b', name: 'Lisboa', city: 'Lisboa', country: 'it', type: 'destination', days: 3, startDate: '2027-05-02', endDate: '2027-05-04' },
      { id: 'c', name: 'Sintra', city: 'Sintra', type: 'day-trip', days: 1, parentStopId: 'b', startDate: '2027-05-03', endDate: '2027-05-03' },
    ];
    const stopDates = sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate));
    const { container } = render(<TripPrintDocument state={state} stopDates={stopDates} tripEnd="2027-05-04" />);
    const doc = within(container);
    expect(doc.getByText('Viagem de teste')).toBeTruthy();
    expect(doc.getAllByText('Voo / transporte')).toHaveLength(2);
    expect(doc.getAllByText('Destino')).toHaveLength(2);
    expect(doc.getAllByText('Bate-volta')).toHaveLength(2);
    expect(doc.getByText('Itália')).toBeTruthy();
    expect(doc.getByText(/01 de mai de 2027.*02 de mai de 2027/)).toBeTruthy();
    const dayTripDetails = doc.getAllByText(/sem pernoite/)[0];
    expect(dayTripDetails.textContent).toContain('1 dia');
    expect(dayTripDetails.textContent).toContain('dentro de Lisboa');
    expect(container.querySelector('input, textarea, select, button, [contenteditable="true"]')).toBeNull();
  });

  it('AC-PDF-03: inclui registros, notas e tarefas sem perder informações preenchidas', () => {
    const state = createEmptyTripState('Viagem de teste');
    state.activities = [{ id: 'a', name: 'Museu', date: '2027-05-02', notes: 'Levar ingresso', link: 'https://example.com/ingresso', price: 20, currency: 'EUR' }];
    state.stays = [{ id: 's', name: 'Hotel', checkIn: '2027-05-02', checkOut: '2027-05-04' }];
    state.transports = [{ id: 't', from: 'Lisboa', to: 'Sintra', mode: 'Trem' }];
    state.reservations = [{ id: 'r', name: 'Jantar', status: 'Reservado' }];
    state.budgets = [{ id: 'b', name: 'Alimentação', estimated: 50, actual: 0, currency: 'EUR' }];
    state.prepTasks = [{ id: 'p', text: 'Passaporte', done: true }];
    state.documents = [{ id: 'd', name: 'Seguro', notes: 'Apólice' }];
    state.dayNotes = { '2027-05-03': 'Encontrar na estação' };
    const { container } = render(<TripPrintDocument state={state} stopDates={[]} tripEnd={state.trip.startDate} />);
    const doc = within(container);
    for (const text of ['Museu', 'Levar ingresso', 'https://example.com/ingresso', 'Hotel', 'Trem', 'Jantar', 'Alimentação', 'Passaporte', 'Concluído', 'Seguro', 'Apólice', 'Encontrar na estação']) {
      expect(doc.getByText(text, { exact: false })).toBeTruthy();
    }
    expect(container.querySelector('input, textarea, select, button')).toBeNull();
  });

  it('AC-HOSPEDAGEM-06 / AC-PDF-03: imprime notas de hospedagem com espaços e linhas vazias como texto', () => {
    const state = createEmptyTripState('Viagem de teste');
    const notes = 'Check-in:  15h\n\n  Estação próxima\n<img src=x onerror=alert(1)>';
    state.stays = [{ id: 's', name: 'Hotel', notes }];
    const { container } = render(<TripPrintDocument state={state} stopDates={[]} tripEnd={state.trip.startDate} />);
    const hotel = within(container).getByRole('heading', { name: 'Hotel' }).closest('article');
    const note = within(hotel).getByText('Notas').nextElementSibling;
    expect(note.textContent).toBe(notes);
    expect(note.children).toHaveLength(0);
    expect(readFileSync('src/assets/styles.css', 'utf8')).toMatch(/\.print-details dd\s*\{[^}]*white-space:\s*pre-wrap\s*;/);
  });
});
