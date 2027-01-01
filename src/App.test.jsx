import { readLocalTrip, persistLocalRepair, resetLocalTrip, writeLocalTrip } from './trip/storage/localTripStorage.js';
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';
import { fallbackEuropeanLocations } from './data/locationData.js';

vi.mock('./lib/supabase.js', () => ({ cloudConfigured: false, supabase: null }));

const STORAGE_KEY = 'rota-trip-planner-v1';

const createStorage = () => {
  const values = new Map();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key) => values.get(String(key)) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => values.delete(String(key)),
    setItem: (key, value) => values.set(String(key), String(value)),
  };
};

const seedLegacyStay = ({
  stayCity = 'Londres',
  stopCity = 'Londres',
  checkIn = '2027-11-26',
  checkOut = '2027-11-29',
} = {}) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
    trip: { startDate: '2027-11-26', totalDays: 5 },
    stops: [{
      id: 'london',
      name: 'Londres',
      city: stopCity,
      country: 'uk',
      type: 'destination',
      days: 3,
      startDate: '2027-11-26',
      endDate: '2027-11-28',
    }],
    stays: [{
      id: 'hotel-london',
      name: 'Hotel Londres',
      city: stayCity,
      checkIn,
      checkOut,
    }],
  }));
};

const openPage = async (user, label) => {
  await user.click(screen.getByRole('button', { name: label }));
};

const submitForm = async (user, fields) => {
  const dialog = screen.getByRole('dialog');
  for (const [label, value] of Object.entries(fields)) {
    const field = within(dialog).getByLabelText(label, { exact: false });
    if (field.tagName === 'SELECT') await user.selectOptions(field, value);
    else await user.type(field, value);
  }
  await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
};

describe('funcionalidades locais do planejador', () => {
  beforeEach(() => {
    const storage = createStorage();
    Object.defineProperty(window, 'localStorage', { configurable: true, value: storage });
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('API indisponível no teste'))));
    window.history.replaceState({}, '', '/');
    window.print = vi.fn();
  });

  afterEach(() => {
    cleanup();
    delete window.print;
    vi.restoreAllMocks();
  });

  it('AC-TEMA-01: disponibiliza a alternância na aplicação sem modificar a viagem', async () => {
    const user = userEvent.setup();
    render(<App />);
    const before = window.localStorage.getItem(STORAGE_KEY);
    await user.click(screen.getByRole('button', { name: 'Modo escuro' }));
    expect(window.localStorage.getItem('rota-interface-theme')).toMatch(/^(dark|light)$/);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(before);
  });

  it('AC-DOCUMENTOS-01 AC-DOCUMENTOS-02: cria e edita uma referência sem upload', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Documentos e notas');
    expect(screen.getByText(/não faz upload de arquivos/i)).toBeTruthy();
    expect(screen.getByText('Nenhum documento ou nota')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Adicionar nota/ }));
    let dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Título', { exact: false }), 'Seguro viagem');
    await user.type(within(dialog).getByLabelText('Notas', { exact: false }), 'Contato da seguradora');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(screen.getByRole('heading', { name: 'Seguro viagem' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Editar Seguro viagem' }));
    dialog = screen.getByRole('dialog');
    const title = within(dialog).getByLabelText('Título', { exact: false });
    await user.clear(title);
    await user.type(title, 'Seguro atualizado');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByRole('heading', { name: 'Seguro atualizado' })).toBeTruthy();
  });

  it('AC-RESERVA-01 AC-RESERVA-02: rejeita intervalo inválido e cadastra a reserva manual', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Reservas');
    await user.click(screen.getByRole('button', { name: /Adicionar reserva/ }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nome da reserva', { exact: false }), 'Museu do Louvre');
    fireEvent.change(within(dialog).getByLabelText('Data', { exact: true }), { target: { value: '2027-11-30' } });
    fireEvent.change(within(dialog).getByLabelText('Data final', { exact: true }), { target: { value: '2027-11-29' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(screen.getByText('A data final deve ser igual ou posterior à data inicial.')).toBeTruthy();
    const endDate = within(dialog).getByLabelText('Data final', { exact: true });
    expect(endDate.getAttribute('aria-invalid')).toBe('true');
    await waitFor(() => expect(document.activeElement).toBe(endDate));
    fireEvent.change(endDate, { target: { value: '2027-11-30' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(screen.getByRole('heading', { name: 'Museu do Louvre' })).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).reservations).toHaveLength(1);
  });

  const seedFlorence = (extra = [], totalDays = 5) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
    trip: { startDate: '2027-11-26', totalDays },
    stops: [
      { id: 'florence', name: 'Florença', city: 'Florença', country: 'it', type: 'destination', days: 3, startDate: '2027-11-26', endDate: '2027-11-28' },
      { id: 'rome', name: 'Roma', city: 'Roma', country: 'it', type: 'destination', days: 2, startDate: '2027-11-29', endDate: '2027-11-30' },
      ...extra,
    ],
  }));
  const readStops = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops;

  it('AC-CRONO-06: cria, valida, exibe, edita e restaura bate-volta de um dia sem hospedagem', async () => {
    seedFlorence();
    const user = userEvent.setup();
    const app = render(<App />);
    await openPage(user, 'Cronograma');
    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));
    let dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nome da etapa', { exact: false }), 'Pisa');
    await user.selectOptions(within(dialog).getByLabelText('Tipo'), 'day-trip');
    await user.selectOptions(within(dialog).getByLabelText('Etapa à qual pertence', { exact: false }), 'florence');
    expect(within(dialog).queryByLabelText('Check-out do destino (opcional)')).toBeNull();
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-11-27' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-28' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(screen.getByText('Bate-volta deve ter 1 dia e a mesma data de ida e retorno.')).toBeTruthy();
    expect(readStops()).toHaveLength(2);
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-27' } });
    fireEvent.change(within(dialog).getByLabelText('Dias alocados', { exact: false }), { target: { value: '2' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(readStops()).toHaveLength(2);
    fireEvent.change(within(dialog).getByLabelText('Dias alocados', { exact: false }), { target: { value: '1' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(readStops().find((stop) => stop.name === 'Pisa')).toMatchObject({
      type: 'day-trip', days: 1, parentStopId: 'florence', startDate: '2027-11-27', endDate: '2027-11-27',
    });
    expect(screen.getByText(/Bate-volta · dentro de Florença/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Adicionar um dia a Pisa' }).disabled).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Editar Pisa' }));
    dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-28' } });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-11-28' } });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(readStops().find((stop) => stop.id !== 'florence' && stop.name === 'Pisa')).toMatchObject({ type: 'day-trip', startDate: '2027-11-28', endDate: '2027-11-28' });

    app.unmount();
    render(<App />);
    expect(screen.getByText(/Bate-volta · dentro de Florença/)).toBeTruthy();
    await openPage(user, 'Hospedagens');
    expect(screen.queryByText('Pisa')).toBeNull();
  });

  it('AC-CRONO-11: cadastra bate-volta com a distribuição completa sem pedir realocação nem aumentar a viagem', async () => {
    seedFlorence();
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nome da etapa', { exact: false }), 'Pisa');
    await user.selectOptions(within(dialog).getByLabelText('Tipo'), 'day-trip');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(readStops()).toHaveLength(2);
    await user.selectOptions(within(dialog).getByLabelText('Etapa à qual pertence', { exact: false }), 'florence');
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-12-05' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-12-05' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(screen.getByText(/dentro dos dias de Florença/)).toBeTruthy();
    expect(readStops()).toHaveLength(2);
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-11-27' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-27' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(screen.queryByText('CONFIRME A DISTRIBUIÇÃO')).toBeNull();
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.stops).toHaveLength(3);
    expect(saved.trip.totalDays).toBe(5);
    expect(saved.stops.filter((stop) => stop.type !== 'day-trip').map((stop) => stop.days)).toEqual([3, 2]);
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
    expect(screen.getByText('5 de 5 dias da viagem')).toBeTruthy();
  });

  it('AC-CRONO-11: edição troca a etapa-pai e a conversão de tipo ajusta o saldo', async () => {
    seedFlorence([{ id: 'pisa', name: 'Pisa', city: 'Pisa', country: 'it', type: 'day-trip', days: 1, parentStopId: 'florence', startDate: '2027-11-27', endDate: '2027-11-27' }]);
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Editar Pisa' }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByLabelText('Etapa à qual pertence', { exact: false }).value).toBe('florence');
    await user.selectOptions(within(dialog).getByLabelText('Etapa à qual pertence', { exact: false }), 'rome');
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-11-30' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-30' } });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(readStops().find((stop) => stop.id === 'pisa')).toMatchObject({ parentStopId: 'rome', startDate: '2027-11-30' });
    expect(screen.getByText('Distribuição completa')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Editar Pisa' }));
    dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Tipo'), 'destination');
    expect(within(dialog).queryByLabelText('Etapa à qual pertence', { exact: false })).toBeNull();
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByText('CONFIRME A DISTRIBUIÇÃO')).toBeTruthy();
    expect(readStops().find((stop) => stop.id === 'pisa').type).toBe('day-trip');
  });

  it('AC-CRONO-11 R09: editar as datas da etapa-pai desloca o bate-volta vinculado', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-01-01', totalDays: 7 },
      stops: [
        { id: 'rome', name: 'Roma', city: 'Roma', country: 'it', type: 'destination', days: 3, startDate: '2027-01-01', endDate: '2027-01-03' },
        { id: 'pisa', name: 'Pisa', city: 'Pisa', country: 'it', type: 'day-trip', days: 1, parentStopId: 'rome', startDate: '2027-01-02', endDate: '2027-01-02' },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    await user.click(screen.getByRole('button', { name: 'Editar Roma' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-01-05' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-01-07' } });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(readStops().find((stop) => stop.id === 'pisa')).toMatchObject({ startDate: '2027-01-06', endDate: '2027-01-06' });
  });

  it('AC-CRONO-11: converter uma etapa de um dia em bate-volta libera o dia e descarta datas do pernoite', async () => {
    seedFlorence([{ id: 'pisa', name: 'Pisa', city: 'Pisa', country: 'it', type: 'destination', days: 1, startDate: '2027-12-01', endDate: '2027-12-01' }], 6);
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Editar Pisa' }));
    const dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Tipo'), 'day-trip');
    await user.selectOptions(within(dialog).getByLabelText('Etapa à qual pertence', { exact: false }), 'rome');
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-11-30' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-30' } });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByText('1 dia disponível')).toBeTruthy();
  });

  it('AC-CRONO-11: viagem antiga com bate-volta sem etapa-pai abre normalmente e sugere a etapa na edição', async () => {
    seedFlorence([{ id: 'pisa', name: 'Pisa', city: 'Pisa', country: 'it', type: 'day-trip', days: 1, startDate: '2027-11-27', endDate: '2027-11-27' }]);
    const before = JSON.stringify(readStops());
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
    expect(JSON.stringify(readStops())).toBe(before);
    await user.click(screen.getByRole('button', { name: 'Editar Pisa' }));
    expect(within(screen.getByRole('dialog')).getByLabelText('Etapa à qual pertence', { exact: false }).value).toBe('florence');
  });

  it('AC-CRONO-08: atividades e reservas seguem a visita correta quando a cidade se repete', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 12 },
      stops: [
        { id: 'first-london', name: 'Londres', city: 'Londres', country: 'uk', type: 'destination', days: 3, startDate: '2027-11-26', endDate: '2027-11-28' },
        { id: 'paris', name: 'Paris', city: 'Paris', country: 'fr', type: 'destination', days: 3, startDate: '2027-11-29', endDate: '2027-12-01' },
        { id: 'later-london', name: 'Londres', city: 'Londres', country: 'uk', type: 'destination', days: 3, startDate: '2027-12-02', endDate: '2027-12-04' },
      ],
      activities: [{ id: 'later-activity', name: 'Museu na segunda visita', city: 'Londres', date: '2027-12-03' }],
      reservations: [{ id: 'later-reservation', name: 'Jantar na segunda visita', destination: 'Londres', date: '2027-12-03' }],
    }));
    const user = userEvent.setup();
    render(<App />);

    await openPage(user, 'Cronograma');

    expect(screen.queryByText('Há registros fora das novas datas. Eles foram preservados:')).toBeNull();
  });

  it('AC-CRONO-08 R15: alerta cidade explícita mesmo quando o país encontra outra visita', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-01-01', totalDays: 6 },
      stops: [
        { id: 'rome', name: 'Roma', city: 'Roma', country: 'it', type: 'destination', days: 3, startDate: '2027-01-01', endDate: '2027-01-03' },
        { id: 'milan', name: 'Milão', city: 'Milão', country: 'it', type: 'destination', days: 3, startDate: '2027-01-04', endDate: '2027-01-06' },
      ],
      activities: [
        { id: 'with-country', name: 'Atividade com país', city: 'Roma', country: 'it', date: '2027-01-04' },
        { id: 'without-country', name: 'Atividade sem país', city: 'Roma', country: '', date: '2027-01-04' },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText(/Atividade com país: atividade em 04 de jan.*fora do período do destino\/viagem\./)).toBeTruthy();
    expect(screen.getByText(/Atividade sem país: atividade em 04 de jan.*fora do período do destino\/viagem\./)).toBeTruthy();
  });

  it('AC-CRONO-11: remover a etapa-pai preserva o bate-volta e limpa o vínculo', async () => {
    seedFlorence([{ id: 'pisa', name: 'Pisa', city: 'Pisa', country: 'it', type: 'day-trip', days: 1, parentStopId: 'florence', startDate: '2027-11-27', endDate: '2027-11-27' }]);
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    await user.click(screen.getByRole('button', { name: 'Remover etapa Florença' }));
    await user.click(screen.getByRole('button', { name: 'Remover', exact: true }));
    await waitFor(() => expect(readStops()).toHaveLength(2));
    const pisa = readStops().find((stop) => stop.id === 'pisa');
    expect(pisa).toMatchObject({ type: 'day-trip', startDate: '2027-11-27' });
    expect(pisa.parentStopId).toBeUndefined();
  });

  const flightStop = (extra = {}) => ({ id: 'back', name: 'Voo de volta', city: 'Roma → Brasil', country: 'flight', type: 'flight', days: 1, ...extra });

  it('AC-CRONO-12 / COR-04-D06: cadastra voo sem controles de dias e com a distribuição completa', async () => {
    seedFlorence();
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nome da etapa', { exact: false }), 'Voo de volta');
    expect(within(dialog).getByLabelText('Dias alocados', { exact: false })).toBeTruthy();
    await user.selectOptions(within(dialog).getByLabelText('Tipo'), 'flight');
    expect(within(dialog).queryByLabelText('Dias alocados', { exact: false })).toBeNull();
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-12-01' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-30' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(readStops()).toHaveLength(2);
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-11-30' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-12-01' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(screen.queryByText('CONFIRME A DISTRIBUIÇÃO')).toBeNull();
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.trip.totalDays).toBe(5);
    expect(saved.stops.find((stop) => stop.name === 'Voo de volta')).toMatchObject({ type: 'flight', startDate: '2027-11-30', endDate: '2027-12-01' });
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
    expect(screen.getByText('5 de 5 dias da viagem')).toBeTruthy();
    const flightRow = screen.getAllByRole('row').find((row) => row.textContent.includes('Voo de volta'));
    expect(within(flightRow).queryByRole('button', { name: 'Adicionar um dia a Voo de volta' })).toBeNull();
    expect(within(flightRow).queryByRole('button', { name: 'Remover um dia de Voo de volta' })).toBeNull();
    expect(within(flightRow).getByText('sem dias próprios')).toBeTruthy();
  });

  it('AC-CRONO-12: editar o voo altera só as datas e trocar o tipo ajusta o saldo', async () => {
    seedFlorence([flightStop({ startDate: '2027-11-30', endDate: '2027-12-01' }), { id: 'pisa', name: 'Pisa', city: 'Pisa', country: 'it', type: 'destination', days: 1, startDate: '2027-12-02', endDate: '2027-12-02' }], 6);
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Editar Voo de volta' }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByLabelText('Dias alocados', { exact: false })).toBeNull();
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-12-02' } });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(readStops().find((stop) => stop.id === 'back')).toMatchObject({ startDate: '2027-11-30', endDate: '2027-12-02' });
    expect(screen.getByText('Distribuição completa')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Editar Pisa' }));
    dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Tipo'), 'flight');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(readStops().find((stop) => stop.id === 'pisa')).toMatchObject({ type: 'flight', startDate: '2027-12-02', endDate: '2027-12-02' });
    expect(screen.getByText('1 dia disponível')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Editar Pisa' }));
    dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Tipo'), 'destination');
    expect(within(dialog).getByLabelText('Dias alocados', { exact: false })).toBeTruthy();
  });

  it('AC-CRONO-12: viagem antiga com dias em voos abre sem alterar dados e libera esses dias no saldo', async () => {
    seedFlorence([flightStop({ id: 'out', name: 'Voo de ida', days: 2 }), flightStop()], 8);
    const before = JSON.stringify(readStops());
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('3 dias disponíveis')).toBeTruthy();
    expect(screen.getByText('5 de 8 dias da viagem')).toBeTruthy();
    expect(JSON.stringify(readStops())).toBe(before);
  });

  it('AC-CRONO-12: ao aumentar um destino o voo seguinte acompanha o fim dele mantendo a duração', async () => {
    seedFlorence([flightStop({ startDate: '2027-11-30', endDate: '2027-12-01' })], 6);
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('1 dia disponível')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Adicionar um dia a Roma' }));
    const stops = readStops();
    expect(stops.find((stop) => stop.id === 'rome')).toMatchObject({ days: 3, endDate: '2027-12-01' });
    expect(stops.find((stop) => stop.id === 'back')).toMatchObject({ days: 1, startDate: '2027-12-01', endDate: '2027-12-02' });
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
  });

  it('AC-CRONO-10: cria, exibe, edita e restaura o trecho de voo sem alterar etapas legadas', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 3 },
      stops: [{ id: 'legacy-flight', name: 'Voo de ida', city: 'Brasil a Lisboa', country: 'flight', type: 'flight', days: 1, startDate: '2027-11-26', endDate: '2027-11-27' }],
    }));
    const user = userEvent.setup();
    const app = render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('Voo de ida')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));
    let dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nome da etapa', { exact: false }), 'Voo de volta');
    expect(within(dialog).queryByLabelText('Trecho')).toBeNull();
    await user.selectOptions(within(dialog).getByLabelText('Tipo'), 'flight');
    const segmentField = within(dialog).getByLabelText('Trecho');
    expect(segmentField.placeholder).toBe('Ex.: FCO → GIG');
    await user.type(segmentField, 'FCO -> GIG');
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-11-27' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-28' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(screen.getByText('FCO -> GIG')).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops).toContainEqual(expect.objectContaining({
      name: 'Voo de volta', type: 'flight', segment: 'FCO -> GIG',
    }));

    await user.click(screen.getByRole('button', { name: 'Editar Voo de volta' }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByLabelText('Trecho').value).toBe('FCO -> GIG');
    fireEvent.change(within(dialog).getByLabelText('Trecho'), { target: { value: 'GIG -> FCO' } });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByText('GIG -> FCO')).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops).toContainEqual(expect.objectContaining({
      name: 'Voo de volta', segment: 'GIG -> FCO',
    }));

    app.unmount();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('GIG -> FCO')).toBeTruthy();
    expect(screen.getByText('Voo de ida')).toBeTruthy();
  });

  it('AC-CRONO-08: cria, valida, edita e restaura o check-out sem aumentar a alocação', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-27', totalDays: 7 }, stops: [],
    }));
    const user = userEvent.setup();
    const app = render(<App />);
    await openPage(user, 'Cronograma');
    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));
    let dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nome da etapa', { exact: false }), 'Londres');
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-29' } });
    fireEvent.change(within(dialog).getByLabelText('Dias alocados', { exact: false }), { target: { value: '3' } });
    fireEvent.change(within(dialog).getByLabelText('Check-out do destino (opcional)'), { target: { value: '2027-11-28' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(screen.getByText(/O check-out deve ser/)).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops).toHaveLength(0);
    fireEvent.change(within(dialog).getByLabelText('Check-out do destino (opcional)'), { target: { value: '2027-11-30' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops[0]).toMatchObject({ days: 3, checkOut: '2027-11-30' });
    expect(screen.getByText(/Check-out: 30 de nov/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Editar Londres' }));
    dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-12-01' } });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByText(/O check-out deve ser/)).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops[0].endDate).toBe('2027-11-29');
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-29' } });
    fireEvent.change(within(dialog).getByLabelText('Check-out do destino (opcional)'), { target: { value: '2027-12-01' } });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    app.unmount();
    render(<App />);
    expect(screen.getByText(/Check-out: 01 de dez/)).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops[0]).toMatchObject({ days: 3, checkOut: '2027-12-01' });
  });

  it('AC-CRONO-08: hospedagem usa o check-out correto e preserva conflitos reais', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-27', totalDays: 7 },
      stops: [
        { id: 'london', name: 'Londres', city: 'Londres', country: 'uk', type: 'destination', days: 3, startDate: '2027-11-27', endDate: '2027-11-29', checkOut: '2027-11-30' },
        { id: 'paris', name: 'Paris', city: 'Paris', country: 'fr', type: 'destination', days: 4, startDate: '2027-11-30', endDate: '2027-12-03' },
      ],
      stays: [
        { id: 'ok', name: 'Hotel Londres', city: 'Londres', checkIn: '2027-11-27', checkOut: '2027-11-30' },
        { id: 'late', name: 'Hotel atrasado', city: 'Londres', checkIn: '2027-11-27', checkOut: '2027-12-01' },
        { id: 'wrong', name: 'Hotel desconhecido', city: 'Oxford', country: 'Reino Unido', checkIn: '2027-11-27', checkOut: '2027-11-30' },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.queryByText(/Hotel Londres: estadia/)).toBeNull();
    expect(screen.getByText(/Hotel atrasado: estadia/)).toBeTruthy();
    expect(screen.getByText(/Hotel desconhecido: cidade/)).toBeTruthy();
    await openPage(user, 'Hospedagens');
    const card = screen.getByRole('heading', { name: 'Hotel atrasado' }).closest('article');
    const action = within(card).getByRole('button', { name: /Usar período do destino · 27 de nov–30 de nov/ });
    action.focus();
    expect(document.activeElement).toBe(action);
    await user.keyboard('{Enter}');
    await user.click(within(screen.getByRole('dialog', { name: 'Atualizar hospedagem' })).getByRole('button', { name: 'Cancelar' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stays.find((stay) => stay.id === 'late').checkOut).toBe('2027-12-01');
    expect(within(card).getByRole('button', { name: /Usar período do destino/ })).toBe(action);
    await user.keyboard('{Enter}');
    await user.click(within(screen.getByRole('dialog', { name: 'Atualizar hospedagem' })).getByRole('button', { name: 'Atualizar' }));
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.stays.find((stay) => stay.id === 'late')).toMatchObject({ checkIn: '2027-11-27', checkOut: '2027-11-30', nights: 3 });
    expect(saved.stops.map((stop) => stop.days)).toEqual([3, 4]);
    expect(screen.queryByText(/Hotel atrasado: estadia/)).toBeNull();
    expect(within(card).queryByRole('button', { name: /Usar período do destino/ })).toBeNull();
  });

  it('AC-NAV-01: abre uma rota direta e mantém a navegação entre seções', async () => {
    window.history.replaceState({}, '', '/hospedagens');
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Hospedagens', level: 1 })).toBeTruthy();
    await openPage(user, 'Cronograma');
    expect(window.location.pathname).toBe('/cronograma');
    expect(screen.getByRole('heading', { name: 'Cronograma', level: 1 })).toBeTruthy();
  });

  it('AC-NAV-05: o nome da viagem leva à visão geral por clique e teclado sem mudar os dados', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ trip: { name: 'VOEPASS 2283' } }));
    window.history.replaceState({}, '', '/orcamento?origem=teste#resumo');
    const user = userEvent.setup();
    render(<App />);
    const breadcrumb = screen.getByRole('navigation', { name: 'Caminho da página' });
    const link = within(breadcrumb).getByRole('link', { name: 'VOEPASS 2283' });
    expect(link.getAttribute('href')).toBe('/');
    await user.click(link);
    expect(window.location.pathname).toBe('/');
    expect(window.location.search + window.location.hash).toBe('?origem=teste#resumo');
    expect(screen.getByRole('heading', { name: 'VOEPASS 2283' })).toBeTruthy();
    expect(within(breadcrumb).queryByRole('link', { name: 'VOEPASS 2283' })).toBeNull();
    expect(within(breadcrumb).getByText('Visão geral').getAttribute('aria-current')).toBe('page');

    await openPage(user, 'Hospedagens');
    const keyboardLink = within(breadcrumb).getByRole('link', { name: 'VOEPASS 2283' });
    keyboardLink.focus();
    expect(document.activeElement).toBe(keyboardLink);
    await user.keyboard('{Enter}');
    expect(window.location.pathname).toBe('/');
    expect(screen.getByRole('heading', { name: 'VOEPASS 2283' })).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).trip.name).toBe('VOEPASS 2283');
  });

  it('AC-NAV-04 AC-LAYOUT-01: mantém o perfil e a viagem visíveis enquanto a navegação pode rolar', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const sidebar = container.querySelector('.sidebar');
    const styles = readFileSync('src/assets/styles.css', 'utf8');
    const sidebarRule = styles.match(/\.sidebar\s*\{([^}]+)\}/)?.[1] || '';
    const navRule = styles.match(/\.nav-list\s*\{([^}]+)\}/)?.[1] || '';
    const footerRule = styles.match(/\.sidebar-bottom\s*\{([^}]+)\}/)?.[1] || '';
    const profileRule = styles.match(/\.profile\s*\{([^}]+)\}/)?.[1] || '';
    const profileIndex = Array.from(sidebar.children).findIndex((child) => child.classList.contains('profile'));
    const tripIndex = Array.from(sidebar.children).findIndex((child) => child.classList.contains('trip-switcher'));

    expect(sidebarRule).toContain('position: fixed');
    expect(sidebarRule).toContain('height: 100dvh');
    expect(sidebarRule).toContain('overflow: hidden');
    expect(navRule).toContain('flex: 1 1 auto');
    expect(navRule).toContain('min-height: 0');
    expect(navRule).toContain('overflow-y: auto');
    expect(footerRule).toContain('flex: 0 0 auto');
    expect(profileRule).toContain('flex: 0 0 auto');
    expect(profileIndex).toBeLessThan(tripIndex);
    expect(within(sidebar).getByRole('navigation', { name: 'Áreas da viagem' })).toBeTruthy();
    expect(within(sidebar).getByText('Viajante')).toBeTruthy();
    expect(within(sidebar).getByText('Eurotrip 2027')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Abrir navegação' }));
    expect(sidebar.classList.contains('sidebar-open')).toBe(true);
    await user.click(within(sidebar).getByRole('button', { name: 'Hospedagens' }));
    expect(sidebar.classList.contains('sidebar-open')).toBe(false);
    expect(screen.getByRole('heading', { name: 'Hospedagens', level: 1 })).toBeTruthy();
  });

  it('AC-NAV-03: usa o mesmo símbolo da marca como favicon', () => {
    const html = readFileSync('index.html', 'utf8');
    const head = new DOMParser().parseFromString(html, 'text/html');
    const favicon = head.querySelector('link[rel="icon"]');
    const { container } = render(<App />);

    expect(favicon.getAttribute('type')).toBe('image/svg+xml');
    expect(favicon.getAttribute('href')).toBe(container.querySelector('.brand-mark').getAttribute('src'));
    expect(readFileSync(`public${favicon.getAttribute('href')}`, 'utf8')).toContain('>r</text>');
  });

  it('AC-NAV-03: atualiza o título no acesso direto, navegação e histórico', async () => {
    window.history.replaceState({}, '', '/lugares');
    const user = userEvent.setup();
    render(<App />);

    expect(document.title).toBe('Lugares | Rota');
    await openPage(user, 'Hospedagens');
    expect(document.title).toBe('Hospedagens | Rota');
    window.history.pushState({}, '', '/lugares');
    fireEvent.popState(window);
    expect(document.title).toBe('Lugares | Rota');
    window.history.pushState({}, '', '/desconhecida');
    fireEvent.popState(window);
    expect(document.title).toBe('Visão geral | Rota');
  });

  it('AC-NAV-03: usa a visão geral para acesso direto a uma rota desconhecida', () => {
    window.history.replaceState({}, '', '/desconhecida');
    render(<App />);

    expect(document.title).toBe('Visão geral | Rota');
    expect(window.location.pathname).toBe('/');
  });

  it('AC-LOCAL-01 R06: exporta o texto truncado e só o substitui após confirmação explícita', async () => {
    const user = userEvent.setup();
    const raw = '{"trip":{"name":"Original"';
    localStorage.setItem(STORAGE_KEY, raw);
    let exported;
    class DownloadURL extends URL {
      static createObjectURL(blob) { exported = blob; return 'blob:viagem'; }
      static revokeObjectURL() {}
    }
    vi.stubGlobal('URL', DownloadURL);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      render(<App />);
      await user.click(screen.getByRole('button', { name: 'Baixar conteúdo original' }));
      const text = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsText(exported);
      });
      expect(text).toBe(raw);
      const restart = screen.getByRole('button', { name: 'Reiniciar viagem local' });
      await user.click(restart);
      await user.click(screen.getByRole('button', { name: 'Cancelar' }));
      expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
      await user.click(restart);
      await user.click(screen.getByRole('button', { name: 'Reiniciar' }));
      expect(screen.getByRole('heading', { name: 'Eurotrip 2027' })).toBeTruthy();
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).trip.name).toBe('Eurotrip 2027');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('AC-LOCAL-01 R06: protege as áreas válidas quando outra coleção está danificada', () => {
    const raw = JSON.stringify({ trip: { name: 'Local' }, activities: [null] });
    localStorage.setItem(STORAGE_KEY, raw);
    render(<App />);
    expect(screen.getByRole('alert').textContent).toContain('preservado');
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });

  it('AC-LOCAL-01 D05: encaminha registro interno inválido à recuperação antes de montar Lugares', () => {
    const raw = JSON.stringify({ trip: { name: 'Local' }, activities: [{ id: 'bad', name: { objeto: true } }] });
    window.history.replaceState({}, '', '/lugares');
    localStorage.setItem(STORAGE_KEY, raw);
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Não foi possível abrir a viagem local' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Baixar conteúdo original' })).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });

  it('AC-LOCAL-01 R06: leitura bloqueada permite tentar novamente e impede escrita automática', async () => {
    const user = userEvent.setup();
    const raw = JSON.stringify({ trip: { name: 'Local' } });
    localStorage.setItem(STORAGE_KEY, raw);
    const get = localStorage.getItem;
    const read = vi.spyOn(localStorage, 'getItem').mockImplementation((key) => {
      if (key === STORAGE_KEY) throw new Error('Leitura indisponível');
      return get(key);
    });
    const write = vi.spyOn(localStorage, 'setItem');
    render(<App />);
    expect(screen.getByRole('alert').textContent).toContain('bloqueou a leitura');
    expect(screen.queryByRole('button', { name: 'Reiniciar viagem local' })).toBeNull();
    read.mockRestore();
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(screen.getByRole('heading', { name: 'Local' })).toBeTruthy();
    expect(write).not.toHaveBeenCalledWith(STORAGE_KEY, expect.anything());
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });

  it('AC-LOCAL-01 R06: falta de espaço oferece exportação e conserva a edição em memória', async () => {
    const user = userEvent.setup();
    render(<App />);
    const original = localStorage.getItem(STORAGE_KEY);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    await user.type(screen.getByLabelText('Escrever comentário'), 'Nova nota');
    await user.click(screen.getByRole('button', { name: 'Adicionar nota' }));
    expect(screen.getByText('Nova nota')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Baixar viagem local' })).toBeTruthy();
    expect(screen.queryByText('Salvo neste dispositivo')).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(original);
  });

  it('AC-LOCAL-01: carrega os dados demonstrativos e persiste alterações no dispositivo', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Eurotrip 2027' })).toBeTruthy();
    await openPage(user, 'Checklists');
    await user.click(screen.getByRole('checkbox', { name: /Verificar validade do passaporte/ }));

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.prepTasks[0].done).toBe(true);
  });

  it('AC-VISAO-01: registra e remove anotações de planejamento na visão geral', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Adicionar nota' }));
    expect(screen.queryByRole('button', { name: 'Remover comentário' })).toBeNull();
    await user.type(screen.getByRole('textbox', { name: 'Escrever comentário' }), 'Decidir datas da viagem');
    await user.click(screen.getByRole('button', { name: 'Adicionar nota' }));
    expect(screen.getByText('Decidir datas da viagem')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Remover comentário' }));
    expect(screen.queryByText('Decidir datas da viagem')).toBeNull();
  });

  it('AC-ROTEIRO-01: navega pelo calendário e adiciona uma atividade ao dia selecionado', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Roteiro diário');

    expect(screen.getByText(/novembro de 2027/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(screen.getByText(/dezembro de 2027/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Mês anterior' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar atividade' }));
    await submitForm(user, { Nome: 'Museu local', País: 'gb', Cidade: 'Londres' });

    expect(screen.getByText('Museu local')).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).activities.some((item) => item.name === 'Museu local')).toBe(true);
  });

  it('AC-LUGARES-01: cadastra lugar e alterna o estado de favorito', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Lugares e atividades');

    await user.click(screen.getAllByRole('button', { name: 'Adicionar aos favoritos' })[0]);
    expect(screen.getByRole('button', { name: 'Remover dos favoritos' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Adicionar lugar' }));
    await submitForm(user, { Nome: 'Museu da cidade', País: 'gb', Cidade: 'Londres' });

    expect(screen.getByRole('heading', { name: 'Museu da cidade' })).toBeTruthy();
  });

  it('AC-HOSPEDAGEM-01: cadastra hospedagem e informa que datas do cronograma não são aplicadas automaticamente', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Hospedagens');

    expect(screen.getByText(/não alteram hospedagens automaticamente/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Adicionar hospedagem' }));
    await submitForm(user, { 'Nome da hospedagem': 'Hotel Central', País: 'gb', Cidade: 'Londres' });

    expect(screen.getByRole('heading', { name: 'Hotel Central' })).toBeTruthy();
  });

  it('AC-HOSPEDAGEM-02: mostra bandeiras no resumo e nos cartões', async () => {
    const user = userEvent.setup();
    render(<App />);
    const london = screen.getByText('Londres', { selector: '.stay-summary strong' }).closest('.stay-summary');
    expect(within(london).getByRole('img', { name: 'Bandeira de Reino Unido' })).toBeTruthy();
    await openPage(user, 'Hospedagens');
    await user.click(screen.getByRole('button', { name: 'Adicionar hospedagem' }));
    await submitForm(user, { 'Nome da hospedagem': 'Hotel Central', País: 'gb', Cidade: 'Londres' });
    const card = screen.getByRole('heading', { name: 'Hotel Central' }).closest('article');
    expect(within(card).getByRole('img', { name: 'Bandeira de Reino Unido' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Adicionar hospedagem' }));
    await submitForm(user, { 'Nome da hospedagem': 'Casa distante', País: 'it', Cidade: 'Roma' });
    await openPage(user, 'Visão geral');
    const known = screen.getByText('Hotel Central', { selector: '.stay-summary strong' }).closest('.stay-summary');
    const second = screen.getByText('Casa distante', { selector: '.stay-summary strong' }).closest('.stay-summary');
    expect(within(known).getByRole('img', { name: 'Bandeira de Reino Unido' })).toBeTruthy();
    expect(within(second).getByRole('img', { name: 'Bandeira de Itália' })).toBeTruthy();
  });

  it('AC-HOSPEDAGEM-04 / AC-CRONO-09: limita novos destinos à Europa e preserva hospedagem antiga fora da lista', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 5 },
      stops: [],
      stays: [{ id: 'legacy-afghan', name: 'Hotel legado', city: 'Kabul', country: 'Afeganistão' }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Hospedagens');
    await user.click(screen.getByRole('button', { name: 'Editar Hotel legado' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByLabelText('País', { exact: false }).value).toBe('Afeganistão');
    expect(within(dialog).getByLabelText('Cidade', { exact: false }).value).toBe('Kabul');
    expect(within(dialog).getByRole('option', { name: 'Afeganistão' })).toBeTruthy();
    expect(within(dialog).getByRole('option', { name: 'Kabul' })).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stays[0]).toMatchObject({
      city: 'Kabul',
      country: 'Afeganistão',
    });
  });

  it.each([
    ['espaço Unicode inicial na hospedagem', '\u00a0londres', 'Londres'],
    ['espaço Unicode final na hospedagem', 'Londres\u2009', 'Londres'],
    ['espaço Unicode inicial na etapa legada', 'Londres', '\u2002Londres'],
    ['espaço Unicode final na etapa legada', 'Londres', 'Londres\u202f'],
  ])('AC-HOSPEDAGEM-03: compara a cidade sem espaços periféricos — %s', async (_case, stayCity, stopCity) => {
    const user = userEvent.setup();
    seedLegacyStay({ stayCity, stopCity });
    render(<App />);

    await openPage(user, 'Cronograma');

    expect(screen.queryByText(/cidade .*não corresponde a uma etapa atual do cronograma/)).toBeNull();
    expect(screen.queryByText(/fora das datas de/)).toBeNull();
  });

  it('AC-HOSPEDAGEM-03: mantém o conflito quando a hospedagem pertence a outra cidade', async () => {
    const user = userEvent.setup();
    seedLegacyStay({ stayCity: 'Manchester' });
    render(<App />);

    await openPage(user, 'Cronograma');

    expect(screen.getByText('Hotel Londres: cidade Manchester não corresponde a uma etapa atual do cronograma.')).toBeTruthy();
  });

  it('AC-HOSPEDAGEM-03: mantém o conflito quando as datas da hospedagem excedem as da etapa', async () => {
    const user = userEvent.setup();
    seedLegacyStay({ checkIn: '2027-11-25' });
    render(<App />);

    await openPage(user, 'Cronograma');

    expect(screen.getByText(/estadia .* fora das datas de Londres/)).toBeTruthy();
    expect(screen.queryByText(/cidade .*não corresponde a uma etapa atual do cronograma/)).toBeNull();
  });

  it('AC-TRANSPORTE-01: permite registrar trechos manualmente sem afirmar que há mapa conectado', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Transportes');

    expect(screen.getByText(/horários, duração e custos devem ser informados manualmente/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Adicionar trecho' }));
    await submitForm(user, { Origem: 'Londres', Destino: 'Paris' });

    expect(screen.getByText('Londres')).toBeTruthy();
    expect(screen.getByText('Paris')).toBeTruthy();
  });

  it('AC-TRANSPORTE-04 AC-ORCAMENTO-05: cria despesa separada sem gravar um vínculo falso', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      budgets: [{ id: 'b1', name: 'Outra despesa', estimated: '0', currency: 'BRL' }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Transportes');
    await user.click(screen.getByRole('button', { name: 'Adicionar trecho' }));
    const dialog = within(screen.getByRole('dialog'));
    const link = dialog.getByLabelText('Vincular a custo já cadastrado');
    const separate = within(link).getByRole('option', { name: 'Criar despesa do deslocamento separadamente' });
    expect(separate.value).toBe('');
    expect(link.options).toHaveLength(2);
    await user.selectOptions(link, 'b1');
    await user.selectOptions(link, separate);
    await submitForm(user, { Origem: 'Londres', Destino: 'Paris', 'Valor total (se conhecido)': '100', Moeda: 'BRL' });
    const [saved] = JSON.parse(window.localStorage.getItem(STORAGE_KEY)).transports;
    expect(saved.linkedBudgetId).toBe('');
    await openPage(user, 'Orçamento');
    expect(screen.getByText('Previsto em reais').parentElement.textContent).toMatch(/R\$\s*100,00/);
    await openPage(user, 'Visão geral');
    expect(screen.getByText('Orçamento previsto').parentElement.textContent).toMatch(/R\$\s*100,00/);
  });

  it('AC-LOCAL-01: a correção de vínculo não sobrescreve uma viagem alterada em outra aba', () => {
    const original = JSON.stringify({ transports: [{ linkedBudgetId: '[object Object]' }] });
    const newer = JSON.stringify({ transports: [{ linkedBudgetId: 'b2' }] });
    window.localStorage.setItem(STORAGE_KEY, original);
    const { repair } = readLocalTrip();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(original);
    window.localStorage.setItem(STORAGE_KEY, newer);
    expect(() => persistLocalRepair(repair)).toThrow(/cópia local mudou/);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(newer);
  });

  it('AC-LOCAL-01 D01: escritas concorrentes preservam a primeira alteração e abrem conflito recuperável', () => {
    const raw = JSON.stringify({
      trip: { name: 'Local' },
      activities: [{ id: 'p0', name: '0' }, { id: 'p1', name: '1' }, { id: 'p2', name: '0' }],
    });
    localStorage.setItem(STORAGE_KEY, raw);
    const tabA = readLocalTrip();
    const tabB = readLocalTrip();
    const stateA = { ...tabA.state, activities: tabA.state.activities.map((item, index) => index === 0 ? { ...item, name: 'A' } : item) };
    const stateB = { ...tabB.state, activities: tabB.state.activities.map((item, index) => index === 1 ? { ...item, name: 'B' } : item) };

    writeLocalTrip(stateA, { expectedRaw: tabA.raw });
    expect(() => writeLocalTrip(stateB, { expectedRaw: tabB.raw })).toThrow(/cópia local mudou/);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).activities.map(({ name }) => name)).toEqual(['A', '1', '0']);
  });

  it('AC-LOCAL-01 D01: detecta mudança da origem durante a leitura sem normalizar nem gravar', () => {
    const raw = JSON.stringify({ trip: { name: 'Antes' } });
    const newer = JSON.stringify({ trip: { name: 'Depois' } });
    let reads = 0;
    const get = localStorage.getItem;
    const set = vi.spyOn(localStorage, 'setItem');
    vi.spyOn(localStorage, 'getItem').mockImplementation((key) => {
      if (key === STORAGE_KEY) return reads++ === 0 ? raw : newer;
      return get(key);
    });

    const result = readLocalTrip();

    expect(result).toMatchObject({ status: 'conflict', raw, currentRaw: newer });
    expect(set).not.toHaveBeenCalledWith(STORAGE_KEY, expect.anything());
  });

  it('AC-LOCAL-01 D01: reinício não remove a cópia de outra aba', () => {
    const original = JSON.stringify({ trip: { name: 'Danificada' } });
    const newer = JSON.stringify({ trip: { name: 'Atual' } });
    localStorage.setItem(STORAGE_KEY, original);
    localStorage.setItem(STORAGE_KEY, newer);

    expect(() => resetLocalTrip(original)).toThrow(/cópia local mudou/);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(newer);
  });

  it('AC-LOCAL-01 D01: evento atrasado não substitui a cópia atual e oferece escolha recuperável', async () => {
    const user = userEvent.setup();
    const raw = JSON.stringify({ trip: { name: 'Antes' } });
    const newer = JSON.stringify({ trip: { name: 'Depois' } });
    localStorage.setItem(STORAGE_KEY, raw);
    render(<App />);
    localStorage.setItem(STORAGE_KEY, newer);

    await act(async () => {
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: raw }));
    });

    expect(screen.getByRole('heading', { name: 'Conflito na cópia local' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Baixar cópia atual' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Baixar meu rascunho' })).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(newer);
    await user.click(screen.getByRole('button', { name: 'Usar cópia atual' }));
    expect(screen.queryByRole('heading', { name: 'Conflito na cópia local' })).toBeNull();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).trip.name).toBe('Depois');
  });

  it('AC-LOCAL-01 AC-TRANSPORTE-04 AC-ORCAMENTO-05: recupera vínculos legados inválidos e preserva o vínculo real', async () => {
    const movement = { from: 'A', to: 'B', includeInBudget: true, currency: 'BRL', linkedBudgetId: '[object Object]' };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      budgets: [{ id: 'b1', name: 'Trem', estimated: '10', currency: 'BRL' }],
      transports: [{ ...movement, id: 't1', price: '60' }, { ...movement, id: 't2', price: '10', linkedBudgetId: 'b1' }],
      localMovements: [{ ...movement, id: 'm1', priceTotal: '30', preferred: true }],
    }));
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByText('Orçamento previsto').parentElement.textContent).toMatch(/R\$\s*100,00/);
    await openPage(user, 'Orçamento');
    expect(screen.getByText('Previsto em reais').parentElement.textContent).toMatch(/R\$\s*100,00/);
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.transports.map(item => item.linkedBudgetId)).toEqual(['', 'b1']);
    expect(saved.localMovements[0].linkedBudgetId).toBe('');
    expect(Object.keys(saved).sort()).toEqual(['budgets', 'localMovements', 'transports']);
    expect(saved.budgets[0].id).toBe('b1');
  });

  it('AC-TRANSPORTE-08: identifica as ações dos cartões de transporte', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      transports: [{ id: 'intercity', name: 'Viagem Paris', from: 'Londres', to: 'Paris' }],
      localMovements: [{ id: 'local', name: 'Passeio Paris', from: 'Torre', to: 'Louvre', preferred: false }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Transportes');
    const checkActions = (name, actions) => {
      for (const [action, tooltip] of actions) {
        const button = screen.getByRole('button', { name: `${action} ${name}` });
        expect(button.getAttribute('data-action-tooltip')).toBe(tooltip);
        button.focus();
        expect(document.activeElement).toBe(button);
      }
    };
    checkActions('Viagem Paris', [['Duplicar', 'Duplicar'], ['Inverter', 'Inverter trajeto'], ['Editar', 'Editar'], ['Remover', 'Remover']]);
    await user.click(screen.getByRole('tab', { name: 'Deslocamentos locais' }));
    checkActions('Passeio Paris', [['Preferir', 'Definir como preferencial'], ['Duplicar', 'Duplicar'], ['Inverter', 'Inverter trajeto'], ['Editar', 'Editar'], ['Remover', 'Remover']]);
  });

  it('AC-TRANSPORTE-07: salva paradas ordenadas e exibe a timeline', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Transportes');
    await user.click(screen.getByRole('tab', { name: 'Deslocamentos locais' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar deslocamento local' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar parada' }));
    await user.type(within(dialog).getByRole('combobox', { name: 'Parada 1' }), 'Arco');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar parada' }));
    await user.type(within(dialog).getByRole('combobox', { name: 'Parada 2' }), 'Louvre');
    await user.click(within(dialog).getByRole('button', { name: 'Subir parada 2' }));
    await submitForm(user, { 'Origem / endereço': 'Torre', 'Destino / endereço': 'Notre-Dame', Modalidade: 'A pé' });
    await waitFor(() => expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).localMovements.at(-1).waypoints).toEqual(['Louvre', 'Arco']));
    const timeline = screen.getByRole('list', { name: 'Pontos do trajeto' });
    expect(within(timeline).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Torre', 'Louvre', 'Arco', 'Notre-Dame']);
  });

  it('AC-TRANSPORTE-07: importa link curto e abre o mesmo link salvo', async () => {
    const url = 'https://maps.app.goo.gl/PTMApeDDLL8pPeud6';
    const points = ['Torre Eiffel', 'Arco do Triunfo', 'Praça da Concórdia', 'Louvre', 'Notre-Dame'];
    fetch.mockImplementation((resource) => resource === '/api/maps-link'
      ? Promise.resolve({ ok: true, json: async () => ({ points }) })
      : Promise.reject(new Error('API indisponível no teste')));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Transportes');
    await user.click(screen.getByRole('tab', { name: 'Deslocamentos locais' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar deslocamento local' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Link da rota no Google Maps'), { target: { value: url } });
    await waitFor(() => expect(within(dialog).getByLabelText('Origem / endereço', { exact: false }).value).toBe('Torre Eiffel'));
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    const timeline = await screen.findByRole('list', { name: 'Pontos do trajeto' });
    expect(within(timeline).getAllByRole('listitem').map((item) => item.textContent)).toEqual(points);
    expect(screen.getByRole('link', { name: 'Ver rota no Google Maps' }).getAttribute('href')).toBe(url);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).localMovements.at(-1)).toMatchObject({
      mapsUrl: url, from: points[0], to: points.at(-1), waypoints: points.slice(1, -1),
    });
    await user.click(screen.getByRole('button', { name: 'Inverter Torre Eiffel → Notre-Dame' }));
    expect(within(screen.getByRole('dialog')).getByLabelText('Link da rota no Google Maps').value).toBe('');
  });

  it('AC-ROTEIRO-02: reconhece trecho intermediário e não atribui custo total à etapa', async () => {
    const url = 'https://maps.app.goo.gl/PTMApeDDLL8pPeud6';
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 1 },
      stops: [{ id: 'paris', name: 'Paris', city: 'Paris', country: 'fr', type: 'destination', days: 1 }],
      stays: [{ id: 'hotel', name: 'Hotel', city: 'Paris', checkIn: '2027-11-26', checkOut: '2027-11-27' }],
      activities: [
        { id: 'a', name: 'Torre', city: 'Paris', date: '2027-11-26', order: 0 },
        { id: 'b', name: 'Louvre', city: 'Paris', date: '2027-11-26', order: 1 },
      ],
      localMovements: [{ id: 'rota', from: 'Hotel', to: 'Louvre', waypoints: ['Torre'], mapsUrl: url, priceTotal: '25', duration: '90 min', preferred: true }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Roteiro diário');
    const legs = document.querySelectorAll('.day-movement-leg');
    expect(legs[0].textContent).toContain('Trecho de uma rota cadastrada');
    expect(legs[1].textContent).toContain('Trecho de uma rota cadastrada');
    expect(legs[0].textContent).not.toContain('90 min');
    expect(legs[0].textContent).not.toContain('25');
    await user.click(within(legs[0]).getByLabelText('Como chegar de Hotel a Torre'));
    expect(within(legs[0]).getByRole('link', { name: 'Ver rota no Google Maps' }).getAttribute('href')).toBe(url);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).localMovements).toHaveLength(1);
  });

  it('AC-TRANSPORTE-07: adapta campos à modalidade e preserva dados ocultos ao editar', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      localMovements: [{ id: 'legacy', name: 'Trajeto', from: 'Hotel', to: 'Museu', country: 'França', city: 'Paris', mode: 'Metrô', boardingPoint: 'Estação A', transfers: 'Linha 2' }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Transportes');
    await user.click(screen.getByRole('tab', { name: 'Deslocamentos locais' }));
    await user.click(screen.getByRole('button', { name: 'Editar Trajeto' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByLabelText('País').tagName).toBe('SELECT');
    expect(dialog.getByLabelText('Cidade').value).toBe('Paris');
    expect(dialog.getByLabelText('Ponto de embarque').value).toBe('Estação A');
    await user.selectOptions(dialog.getByLabelText('Modalidade'), 'A pé');
    expect(dialog.queryByLabelText('Ponto de embarque')).toBeNull();
    expect(dialog.queryByLabelText('Baldeações')).toBeNull();
    await user.selectOptions(dialog.getByLabelText('Modalidade'), 'Metrô');
    expect(dialog.getByLabelText('Baldeações').value).toBe('Linha 2');
    await user.selectOptions(dialog.getByLabelText('Modalidade'), 'A pé');
    await user.click(dialog.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() => expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).localMovements[0]).toEqual(expect.objectContaining({
      country: 'França', city: 'Paris', mode: 'A pé', boardingPoint: 'Estação A', transfers: 'Linha 2',
    })));
  });

  it('AC-TRANSPORTE-07: oferece locais personalizados fora das listas', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Transportes');
    await user.click(screen.getByRole('tab', { name: 'Deslocamentos locais' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar deslocamento local' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.selectOptions(dialog.getByLabelText('País'), '__custom__');
    await user.type(dialog.getByLabelText('Outro país'), 'Japão');
    await user.selectOptions(dialog.getByLabelText('Cidade'), '__custom__');
    await user.type(dialog.getByLabelText('Outra cidade'), 'Tóquio');
    await user.type(dialog.getByRole('combobox', { name: 'Origem / endereço' }), 'Hotel');
    await user.type(dialog.getByRole('combobox', { name: 'Destino / endereço' }), 'Museu');
    await user.click(dialog.getByRole('button', { name: 'Adicionar' }));
    await waitFor(() => expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).localMovements.at(-1)).toEqual(expect.objectContaining({ country: 'Japão', city: 'Tóquio' })));
  });

  it('AC-TRANSPORTE-07: oferece cidades do país selecionado e limpa cidade ao mudar país', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Transportes');
    await user.click(screen.getByRole('tab', { name: 'Deslocamentos locais' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar deslocamento local' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.selectOptions(dialog.getByLabelText('País'), 'França');
    await user.selectOptions(dialog.getByLabelText('Cidade'), 'Paris');
    await user.selectOptions(dialog.getByLabelText('País'), 'Itália');
    expect(dialog.getByLabelText('Cidade').value).toBe('');
    expect(within(dialog.getByLabelText('Cidade')).getByRole('option', { name: 'Roma' })).toBeTruthy();
  });

  it('AC-TRANSPORTE-02: sugere hospedagem pela cidade e data ao cadastrar atividade', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 5 },
      stays: [
        { id: 'early', name: 'Hotel anterior', city: 'Londres', address: 'Rua Antiga', checkIn: '2027-11-26', checkOut: '2027-11-28' },
        { id: 'late', name: 'Hotel atual', city: 'LONDRES', address: 'Rua Nova', checkIn: '2027-11-28', checkOut: '2027-12-01' },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Lugares e atividades');
    await user.click(screen.getByRole('button', { name: 'Adicionar lugar' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Cidade', { exact: false }), 'Londres');
    const origin = within(dialog).getByLabelText('Origem sugerida para o deslocamento', { exact: false });
    expect(origin.value).toBe('Rua Antiga');
    fireEvent.change(within(dialog).getByLabelText('Data'), { target: { value: '2027-11-29' } });
    expect(origin.value).toBe('Rua Nova');
    await user.clear(origin);
    await user.type(origin, 'Origem personalizada');
    expect(origin.value).toBe('Origem personalizada');
  });

  it('AC-TRANSPORTE-03 AC-ROTEIRO-02: reutiliza deslocamentos locais na linha do tempo e em Como chegar', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 3, travelers: ['Ana', 'Bia'] },
      stays: [{ id: 'hotel', name: 'Hotel Londres', city: 'Londres', address: 'Hotel Londres', checkIn: '2027-11-26', checkOut: '2027-11-29' }],
      activities: [
        { id: 'activity-1', name: 'Buckingham Palace', city: 'Londres', address: 'Buckingham Palace', date: '2027-11-26', time: '09:00', order: 0 },
        { id: 'activity-2', name: 'Big Ben', city: 'Londres', address: 'Big Ben', date: '2027-11-26', time: '13:00', order: 1 },
      ],
      localMovements: [{
        id: 'movement-1', name: 'Hotel Londres → Buckingham Palace', routeKey: 'stay-palace',
        from: 'Hotel Londres', to: 'Buckingham Palace', category: 'Hospedagem → atividade',
        mode: 'Metrô', date: '2027-11-26', distance: '4.5', duration: '20 min',
        pricePerPerson: '3', currency: 'GBP', preferred: true,
      }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Transportes');
    await user.click(screen.getByRole('tab', { name: 'Deslocamentos locais' }));
    expect(screen.getByRole('heading', { name: 'Hotel Londres → Buckingham Palace' })).toBeTruthy();
    await openPage(user, 'Roteiro diário');
    expect(screen.getByText(/Metrô · 4\.5 km informados · 20 min/)).toBeTruthy();
    expect(screen.getAllByText('Como chegar').length).toBeGreaterThan(0);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).localMovements).toHaveLength(1);
  });

  it('AC-HOSPEDAGEM-05: edita uma alternativa existente e preserva as linhas das instruções', async () => {
    const instructions = 'Primeira linha\nSegunda linha\n\nÚltima linha';
    const movements = [
      { id: 'metro', routeKey: 'route-1', from: 'Aeroporto', to: 'Hotel Londres', mode: 'Metrô', preferred: true, instructions: 'Rota de metrô' },
      { id: 'bus', routeKey: 'route-1', from: 'Aeroporto', to: 'Hotel Londres', mode: 'Ônibus', preferred: false, instructions: 'Rota antiga', waypoints: ['Estação'] },
    ];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 3 },
      stays: [{ id: 'hotel', name: 'Hotel Londres', city: 'Londres', address: 'Hotel Londres' }],
      localMovements: movements,
    }));
    const user = userEvent.setup();
    const app = render(<App />);
    await openPage(user, 'Hospedagens');
    await user.click(screen.getByText('Como chegar'));
    await user.click(screen.getByRole('button', { name: 'Editar deslocamento Aeroporto → Hotel Londres, Ônibus' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar deslocamento local' });
    const input = within(dialog).getByLabelText('Instruções detalhadas');
    expect(input.value).toBe('Rota antiga');
    await user.clear(input);
    await user.type(input, instructions);
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY)).localMovements;
      expect(saved).toHaveLength(2);
      expect(saved[0]).toMatchObject(movements[0]);
      expect(saved[1]).toMatchObject({ ...movements[1], instructions });
    });
    const rendered = screen.getByText((_, element) => element.classList.contains('directions-instructions') && element.textContent === instructions);
    expect(rendered.textContent).toBe(instructions);
    expect(readFileSync('src/assets/styles.css', 'utf8')).toMatch(/\.directions-instructions\s*\{[^}]*white-space:\s*pre-wrap\s*;/);
    app.unmount();
    render(<App />);
    await openPage(user, 'Transportes');
    await user.click(screen.getByRole('tab', { name: 'Deslocamentos locais' }));
    const transportInstructions = screen.getByText((_, element) => element.tagName === 'P' && element.textContent === instructions);
    await user.click(within(transportInstructions.closest('article')).getByRole('button', { name: 'Editar Aeroporto → Hotel Londres' }));
    expect(within(screen.getByRole('dialog')).getByLabelText('Instruções detalhadas').value).toBe(instructions);
  });

  it('AC-TRANSPORTE-05: planeja chegada a partir do ponto cadastrado sem assumir o modal local', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 3 },
      transports: [{
        id: 'train-arrival', from: 'Paris', to: 'Amsterdam', mode: 'Trem',
        arrivalPoint: 'Amsterdam Centraal', arrivalPointType: 'Estação ferroviária', date: '2027-11-27',
      }],
      stays: [{
        id: 'hotel-amsterdam', name: 'Hotel Canal', city: 'Amsterdam', address: 'Canal Street',
        checkIn: '2027-11-27', checkOut: '2027-11-29',
      }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Transportes');
    await user.click(screen.getByRole('tab', { name: 'Deslocamentos locais' }));
    await user.click(screen.getByRole('button', { name: 'Planejar trecho' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByLabelText('Origem / endereço', { exact: false }).value).toBe('Amsterdam Centraal');
    expect(within(dialog).getByLabelText('Destino / endereço', { exact: false }).value).toBe('Canal Street');
    expect(within(dialog).getByLabelText('Tipo de deslocamento', { exact: false }).value).toBe('Estação → hospedagem');
    expect(within(dialog).getByLabelText('Modalidade', { exact: false }).value).toBe('');
  });

  it('AC-CRONO-04: exibe partida e chegada do voo e ordena etapas por data editável', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 4 },
      stops: [
        { id: 'out', name: 'Voo de ida', city: 'Brasil → Londres', country: 'flight', type: 'flight', days: 1, startDate: '2027-11-26', endDate: '2027-11-27' },
        { id: 'london', name: 'Londres', city: 'Londres', country: 'uk', type: 'destination', days: 4 },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');

    const table = screen.getByRole('table');
    let rows = within(table).getAllByRole('row');
    const outboundRow = rows.find((row) => within(row).queryByRole('button', { name: 'Editar Voo de ida' }));
    expect(outboundRow.textContent).toMatch(/26 de nov.*27 de nov/);
    const outboundIndex = rows.findIndex((row) => within(row).queryByRole('button', { name: 'Editar Voo de ida' }));
    const londonIndex = rows.findIndex((row) => within(row).queryByRole('button', { name: 'Editar Londres' }));
    expect(outboundIndex).toBeLessThan(londonIndex);

    await user.click(screen.getByRole('button', { name: 'Editar Londres' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-11-25' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-28' } });
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));

    const savedStop = JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops.find((stop) => stop.id === 'london');
    expect(savedStop).toMatchObject({ startDate: '2027-11-25', endDate: '2027-11-28', days: 4 });
    rows = within(table).getAllByRole('row');
    expect(within(rows[1]).getByRole('button', { name: 'Editar Londres' })).toBeTruthy();
    expect(within(rows[2]).getByRole('button', { name: 'Editar Voo de ida' })).toBeTruthy();
    await openPage(user, 'Roteiro diário');
    expect(screen.getByText(/Londres · Dia da viagem 1/)).toBeTruthy();
  });

  it('AC-CRONO-04: permite definir datas ao adicionar uma etapa e preserva a duração total alocada', async () => {
    const user = userEvent.setup();
    const storage = window.localStorage;
    storage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 1 },
      stops: [],
    }));
    render(<App />);
    await openPage(user, 'Cronograma');
    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nome da etapa', { exact: false }), 'Lisboa');
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-11-26' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-28' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.stops[0]).toMatchObject({ name: 'Lisboa', startDate: '2027-11-26', endDate: '2027-11-28', days: 1 });
    expect(screen.getByText(/26 de nov–28 de nov/)).toBeTruthy();
  });

  it('AC-CRONO-05 AC-CRONO-07: botões atualizam datas consecutivas e consomem saldo sem mudar a viagem', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 6 },
      stops: [
        { id: 'london', name: 'Londres', city: 'Londres', country: 'uk', type: 'destination', days: 2, startDate: '2027-11-26', endDate: '2027-11-27' },
        { id: 'france', name: 'França', city: 'França', country: 'fr', type: 'destination', days: 2, startDate: '2027-11-28', endDate: '2027-11-29' },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    const table = screen.getByRole('table');

    expect(screen.getByText('2 dias disponíveis')).toBeTruthy();
    await user.click(within(table).getByRole('button', { name: 'Adicionar um dia a Londres' }));
    let saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.trip.totalDays).toBe(6);
    expect(screen.getByText('1 dia disponível')).toBeTruthy();
    expect(saved.stops).toMatchObject([
      { id: 'london', days: 3, startDate: '2027-11-26', endDate: '2027-11-28' },
      { id: 'france', startDate: '2027-11-29', endDate: '2027-11-30' },
    ]);
    expect(screen.getByLabelText(/Data final/).value).toBe('2027-12-01');

    await user.click(within(table).getByRole('button', { name: 'Remover um dia de Londres' }));
    saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.trip.totalDays).toBe(6);
    expect(saved.stops).toMatchObject([
      { id: 'london', days: 2, endDate: '2027-11-27' },
      { id: 'france', startDate: '2027-11-28', endDate: '2027-11-29' },
    ]);
    expect(screen.getByText('2 dias disponíveis')).toBeTruthy();
    expect(screen.getByLabelText(/Data final/).value).toBe('2027-12-01');
  });

  it('AC-CRONO-05: mover o início preserva a duração e desloca as datas explícitas das etapas', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 5 },
      stops: [
        { id: 'out', name: 'Voo de ida', city: 'Brasil → Londres', country: 'flight', type: 'flight', days: 1, startDate: '2027-11-26', endDate: '2027-11-27' },
        { id: 'london', name: 'Londres', city: 'Londres', country: 'uk', type: 'destination', days: 3, startDate: '2027-11-27', endDate: '2027-11-29' },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');

    fireEvent.change(screen.getByLabelText('Início'), { target: { value: '2027-11-27' } });
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.trip).toMatchObject({ startDate: '2027-11-27', totalDays: 5 });
    expect(saved.stops).toMatchObject([
      { id: 'out', startDate: '2027-11-27', endDate: '2027-11-28' },
      { id: 'london', startDate: '2027-11-28', endDate: '2027-11-30' },
    ]);
    expect(screen.getByLabelText('Data final').value).toBe('2027-12-01');
    expect(screen.getByLabelText(/Duração/).value).toBe('5');
  });

  it('AC-CRONO-05 AC-CRONO-07: duração atualiza fim imediatamente sem perder foco durante digitação', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 5 },
      stops: [],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    const duration = screen.getByLabelText(/Duração/);

    await user.clear(duration);
    await user.type(duration, '1');
    expect(document.activeElement).toBe(duration);
    expect(screen.getByLabelText(/Data final/).value).toBe('2027-11-26');
    await user.type(duration, '2');
    expect(document.activeElement).toBe(duration);
    expect(duration.value).toBe('12');
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).trip.totalDays).toBe(12);
    expect(screen.getByLabelText(/Data final/).value).toBe('2027-12-07');
  });

  it('AC-CRONO-07: duração parcial menor que as etapas mostra fim provisório sem perder foco', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 21 },
      stops: [{ id: 'milan', name: 'Milão', city: 'Milão', country: 'it', type: 'destination', days: 21 }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    const duration = screen.getByLabelText(/Duração/);
    await user.clear(duration);
    await user.type(duration, '2');
    expect(document.activeElement).toBe(duration);
    expect(duration.value).toBe('2');
    expect(screen.getByLabelText('Data final').value).toBe('2027-11-27');
    expect(screen.getByText(/Data final provisória/)).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).trip.totalDays).toBe(21);
    await user.type(duration, '9');
    expect(document.activeElement).toBe(duration);
    expect(screen.getByLabelText('Data final').value).toBe('2027-12-24');
    expect(screen.getByText('8 dias disponíveis')).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).trip.totalDays).toBe(29);
  });

  it('AC-CRONO-07: cliques repetidos em Milão consomem saldo e bloqueiam excesso no mesmo lote', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 5 },
      stops: [
        { id: 'milan', name: 'Milão', city: 'Milão', country: 'it', type: 'destination', days: 2 },
        { id: 'rome', name: 'Roma', city: 'Roma', country: 'it', type: 'destination', days: 2 },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    expect(screen.getByText('1 dia disponível')).toBeTruthy();
    const plus = screen.getByRole('button', { name: 'Adicionar um dia a Milão' });
    act(() => { fireEvent.click(plus); fireEvent.click(plus); fireEvent.click(plus); });
    let saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.trip.totalDays).toBe(5);
    expect(saved.stops.map((stop) => stop.days)).toEqual([3, 2]);
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
    const dialog = screen.getByRole('dialog', { name: 'Realocar um dia' });
    expect(within(dialog).getByRole('button', { name: 'Confirmar realocação' }).disabled).toBe(true);
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await user.click(screen.getByRole('button', { name: 'Remover um dia de Milão' }));
    saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.stops.map((stop) => stop.days)).toEqual([2, 2]);
    expect(screen.getByText('1 dia disponível')).toBeTruthy();
  });

  it('AC-CRONO-07: reprodução de 20 para 29 dias e incrementos em Milão consome os 9 dias', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 20 },
      stops: [
        { id: 'out', name: 'Voo de ida', city: 'GIG - LHR', country: 'flight', type: 'flight', days: 1 },
        { id: 'uk', name: 'Reino Unido', city: 'Londres', country: 'uk', type: 'destination', days: 3 },
        { id: 'fr', name: 'França', city: 'Paris', country: 'fr', type: 'destination', days: 3 },
        { id: 'nl', name: 'Países Baixos', city: 'Amsterdã', country: 'nl', type: 'destination', days: 4 },
        { id: 'milan', name: 'Milão', city: 'Milão', country: 'it', type: 'destination', days: 4 },
        { id: 'rome', name: 'Roma', city: 'Roma', country: 'it', type: 'destination', days: 6 },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    const duration = screen.getByLabelText(/Duração/);
    await user.clear(duration);
    await user.type(duration, '29');
    expect(document.activeElement).toBe(duration);
    expect(screen.getByLabelText('Data final').value).toBe('2027-12-24');
    expect(screen.getByText('9 dias disponíveis')).toBeTruthy();
    for (let remaining = 8; remaining >= 0; remaining -= 1) {
      await user.click(screen.getByRole('button', { name: 'Adicionar um dia a Milão' }));
      expect(screen.getByText(remaining === 0 ? 'Distribuição completa' : `${remaining} ${remaining === 1 ? 'dia disponível' : 'dias disponíveis'}`)).toBeTruthy();
    }
    await user.click(screen.getByRole('button', { name: 'Adicionar um dia a Milão' }));
    const dialog = screen.getByRole('dialog', { name: 'Realocar um dia' });
    expect(within(dialog).getByRole('button', { name: 'Confirmar realocação' }).disabled).toBe(true);
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.trip.totalDays).toBe(29);
    expect(saved.stops.find((stop) => stop.id === 'milan').days).toBe(13);
    expect(saved.stops.find((stop) => stop.id === 'rome').days).toBe(6);
  });

  it('AC-CRONO-07: valores extremos não alteram a duração nem criam alocação inválida', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 5 },
      stops: [{ id: 'milan', name: 'Milão', city: 'Milão', country: 'it', type: 'destination', days: 2 }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    const duration = screen.getByLabelText(/Duração/);
    fireEvent.change(duration, { target: { value: '999999999999999999' } });
    fireEvent.blur(duration);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).trip.totalDays).toBe(5);
    await user.click(screen.getByRole('button', { name: 'Editar Milão' }));
    const form = screen.getByRole('dialog');
    fireEvent.change(within(form).getByLabelText('Dias alocados', { exact: false }), { target: { value: '999999999999999999' } });
    await user.click(within(form).getByRole('button', { name: 'Salvar alterações' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops[0].days).toBe(2);
    expect(screen.getByText('Informe um número válido de dias alocados.')).toBeTruthy();
  });

  it('AC-CRONO-05: alterar data final recalcula a duração inclusiva', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 5 },
      stops: [],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');

    fireEvent.change(screen.getByLabelText(/Data final/), { target: { value: '2027-12-02' } });
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).trip.totalDays).toBe(7);
    expect(screen.getByLabelText(/Duração/).value).toBe('7');
  });

  it('AC-CRONO-07: edição de etapa dentro do saldo atualiza a distribuição imediatamente', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 4 },
      stops: [{ id: 'a', name: 'A', city: 'A', country: 'uk', type: 'destination', days: 2, startDate: '2027-11-26', endDate: '2027-11-29' }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    await user.click(screen.getByRole('button', { name: 'Editar A' }));
    const form = screen.getByRole('dialog');
    fireEvent.change(within(form).getByLabelText('Dias alocados', { exact: false }), { target: { value: '3' } });
    await user.click(within(form).getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByText('1 dia disponível')).toBeTruthy();
    expect(screen.getByLabelText(/Duração/).value).toBe('4');
    expect(screen.getByLabelText(/Data final/).value).toBe('2027-11-29');
  });

  it('AC-CRONO-01: rejeita alocação maior que o intervalo de datas visível', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 10 },
      stops: [],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nome da etapa', { exact: false }), 'Lisboa');
    fireEvent.change(within(dialog).getByLabelText('Dias alocados', { exact: false }), { target: { value: '6' } });
    fireEvent.change(within(dialog).getByLabelText('Data inicial / partida', { exact: false }), { target: { value: '2027-11-26' } });
    fireEvent.change(within(dialog).getByLabelText('Data final / chegada', { exact: false }), { target: { value: '2027-11-30' } });
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));

    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops).toEqual([]);
    expect(screen.getByText(/alocação não pode exceder os dias visíveis/i)).toBeTruthy();
  });

  it('AC-CRONO-07: bloqueia excesso em edição e exige escolha explícita antes de transferir dias', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 5 },
      stops: [
        { id: 'a', name: 'A', city: 'A', country: 'uk', type: 'destination', days: 2, startDate: '2027-11-26', endDate: '2027-11-30' },
        { id: 'b', name: 'B', city: 'B', country: 'fr', type: 'destination', days: 2, startDate: '2027-12-01', endDate: '2027-12-02' },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    await user.click(screen.getByRole('button', { name: 'Editar A' }));
    const form = screen.getByRole('dialog', { name: 'Editar etapa' });
    fireEvent.change(within(form).getByLabelText('Dias alocados', { exact: false }), { target: { value: '300' } });
    await user.click(within(form).getByRole('button', { name: 'Salvar alterações' }));
    let allocation = screen.getByRole('dialog', { name: 'Realocar um dia' });
    expect(within(allocation).getByText(/Não há saldo livre suficiente/)).toBeTruthy();
    expect(within(allocation).getByText(/não pode exceder os dias visíveis/)).toBeTruthy();
    expect(within(allocation).getByRole('button', { name: 'Confirmar realocação' }).disabled).toBe(true);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops.map((stop) => stop.days)).toEqual([2, 2]);
    await user.click(within(allocation).getByRole('button', { name: 'Cancelar' }));

    fireEvent.change(within(form).getByLabelText('Dias alocados', { exact: false }), { target: { value: '4' } });
    await user.click(within(form).getByRole('button', { name: 'Salvar alterações' }));
    allocation = screen.getByRole('dialog', { name: 'Realocar um dia' });
    expect(within(allocation).getByText(/retirar 1 dia/)).toBeTruthy();
    fireEvent.change(within(allocation).getByLabelText('Dias a retirar de B'), { target: { value: '1' } });
    await user.click(within(allocation).getByRole('button', { name: 'Confirmar realocação' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops.map((stop) => stop.days)).toEqual([4, 1]);
    expect(screen.getByText('Distribuição completa')).toBeTruthy();
  });

  it('AC-CRONO-07 AC-CRONO-02 AC-DIALOGO-01: bloqueia botão sem saldo e volta ao formulário ao cancelar excesso na criação', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { startDate: '2027-11-26', totalDays: 2 },
      stops: [{ id: 'a', name: 'A', city: 'A', country: 'uk', type: 'destination', days: 2, startDate: '2027-11-26', endDate: '2027-11-27' }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    await user.click(screen.getByRole('button', { name: 'Adicionar um dia a A' }));
    let allocation = screen.getByRole('dialog', { name: 'Realocar um dia' });
    expect(within(allocation).getByText(/Não há saldo livre suficiente/)).toBeTruthy();
    await user.click(within(allocation).getByRole('button', { name: 'Cancelar' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));
    const form = screen.getByRole('dialog', { name: 'Adicionar etapa ao cronograma' });
    await user.type(within(form).getByLabelText('Nome da etapa', { exact: false }), 'Nova');
    fireEvent.change(within(form).getByLabelText('Dias alocados', { exact: false }), { target: { value: '300' } });
    await user.click(within(form).getByRole('button', { name: 'Adicionar', exact: true }));
    allocation = screen.getByRole('dialog', { name: 'Redistribuir dias para a nova etapa' });
    expect(within(allocation).getByText(/retirar 300 dia/)).toBeTruthy();
    expect(form.closest('[inert]')).toBeTruthy();
    expect(allocation.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    expect(form.closest('[inert]')).toBeNull();
    expect(form.contains(document.activeElement)).toBe(true);
    expect(within(form).getByLabelText('Dias alocados', { exact: false }).value).toBe('300');
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops).toHaveLength(1);
  });

  it('AC-ORCAMENTO-01: cria e edita custos em reais e atualiza os totais', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Orçamento');

    await user.click(screen.getByRole('button', { name: 'Adicionar custo' }));
    let dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Descrição/), 'Hospedagem');
    await user.type(within(dialog).getByLabelText('Previsto em reais (R$)'), '12000');
    expect(within(dialog).queryByLabelText(/moeda|taxa/i)).toBeNull();
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));

    const savedAfterCreate = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(savedAfterCreate.budgets[0]).toMatchObject({ name: 'Hospedagem', estimated: '12000', currency: 'BRL' });
    expect(screen.getAllByText(/R\$\s*12\.000,00/).length).toBeGreaterThan(1);
    expect(/R\$\s*12\.000,00/.test(screen.getByText('Previsto em reais').parentElement.textContent)).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Editar Hospedagem' }));
    dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Realizado em reais (R$)'), '11800');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));

    const savedAfterEdit = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(savedAfterEdit.budgets[0]).toMatchObject({ estimated: '12000', actual: '11800', currency: 'BRL' });
    expect(screen.getAllByText(/R\$\s*11\.800,00/).length).toBeGreaterThan(1);
    expect(/R\$\s*200,00/.test(screen.getByText('Saldo em reais (previsto − realizado)').parentElement.textContent)).toBe(true);
  });

  it('AC-ORCAMENTO-07: usa viajantes da viagem, preserva registros antigos e mantém Compartilhado', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { travelers: ['Ana Costa', 'Bia Lima'] },
      budgets: [{ id: 'legacy-budget', name: 'Custo antigo', traveler: 'Bia Lima', estimated: '10', actual: '', currency: 'BRL' }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Orçamento');

    await user.click(screen.getByRole('button', { name: 'Adicionar custo' }));
    let dialog = screen.getByRole('dialog');
    let traveler = within(dialog).getByLabelText(/Viajante/);
    expect(traveler.value).toBe('shared');
    expect(within(traveler).getByRole('option', { name: 'Ana Costa' })).toBeTruthy();
    expect(within(traveler).getByRole('option', { name: 'Bia Lima' })).toBeTruthy();
    expect(within(traveler).getByRole('option', { name: 'Compartilhado' })).toBeTruthy();
    expect(within(traveler).queryByRole('option', { name: 'Você' })).toBeNull();
    expect(within(traveler).queryByRole('option', { name: 'Viajante 2' })).toBeNull();
    await user.selectOptions(traveler, 'local:Ana%20Costa');
    await user.type(within(dialog).getByLabelText(/Descrição/), 'Custo da Ana');
    await user.type(within(dialog).getByLabelText('Previsto em reais (R$)'), '20');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));

    let saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.budgets[1]).toMatchObject({ name: 'Custo da Ana', traveler: 'Ana Costa', travelerId: null });
    expect(saved.budgets[1]).not.toHaveProperty('travelerSelection');

    await user.click(screen.getByRole('button', { name: 'Adicionar custo' }));
    dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Descrição/), 'Custo conjunto');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar', exact: true }));
    saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.budgets[2]).toMatchObject({ name: 'Custo conjunto', traveler: 'Compartilhado', travelerId: null });

    await user.click(screen.getByRole('button', { name: 'Editar Custo antigo' }));
    dialog = screen.getByRole('dialog');
    traveler = within(dialog).getByLabelText(/Viajante/);
    expect(traveler.value).toBe('legacy:Bia Lima');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.budgets[0]).toMatchObject({ traveler: 'Bia Lima', travelerId: null });
    expect(saved.budgets[0]).not.toHaveProperty('travelerSelection');
  });

  it('AC-ORCAMENTO-06, AC-VISAO-04, AC-NAV-06: preserva registros legados e exibe totais em reais na visão geral', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { budgetCurrency: 'EUR' },
      budgets: [
        { id: 'legacy-eur', name: 'Bilhetes antigos', estimated: '100', actual: '80', currency: 'EUR', exchangeRate: '5.2', exchangeCurrency: 'BRL' },
        { id: 'legacy-rate', name: 'Taxa não é despesa', estimated: '', actual: '', currency: 'BRL', exchangeRate: '12000' },
        { id: 'legacy-unknown', name: 'Moeda desconhecida', estimated: '25', actual: '10', exchangeRate: '12000' },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Orçamento');

    expect(/R\$\s*0,00/.test(screen.getByText('Previsto em reais').parentElement.textContent)).toBe(true);
    expect(screen.getByText(/Registro original em EUR/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Editar Bilhetes antigos' }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Previsto original:.*100,00/)).toBeTruthy();
    expect(within(dialog).getByText(/Taxa registrada: 5.2 BRL/)).toBeTruthy();
    expect(within(dialog).queryByLabelText(/Taxa manual/i)).toBeNull();
    await user.type(within(dialog).getByLabelText(/Equivalente previsto informado em reais/), '520');
    await user.type(within(dialog).getByLabelText(/Equivalente realizado informado em reais/), '416');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));

    let saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.budgets[0]).toMatchObject({
      estimated: '100', actual: '80', currency: 'EUR', exchangeRate: '5.2', exchangeCurrency: 'BRL',
      estimatedBrl: '520', actualBrl: '416',
    });
    expect(screen.getAllByText(/R\$\s*520,00/).length).toBeGreaterThan(1);
    expect(screen.getAllByText(/R\$\s*416,00/).length).toBeGreaterThan(1);

    await user.click(screen.getByRole('button', { name: 'Editar Taxa não é despesa' }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Taxa histórica preservada/)).toBeTruthy();
    expect(within(dialog).getByLabelText('Previsto em reais (R$)').value).toBe('');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.budgets[1]).toMatchObject({ estimated: '', actual: '', currency: 'BRL', exchangeRate: '12000' });
    expect(/R\$\s*520,00/.test(screen.getByText('Previsto em reais').parentElement.textContent)).toBe(true);

    expect(screen.getByText(/Moeda original não informada/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Editar Moeda desconhecida' }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Moeda original não informada/)).toBeTruthy();
    await user.type(within(dialog).getByLabelText(/Equivalente previsto informado em reais/), '50');
    await user.type(within(dialog).getByLabelText(/Equivalente realizado informado em reais/), '20');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.budgets[2]).toMatchObject({ estimated: '25', actual: '10', exchangeRate: '12000', estimatedBrl: '50', actualBrl: '20' });
    expect(saved.budgets[2].currency).toBeUndefined();
    expect(/R\$\s*570,00/.test(screen.getByText('Previsto em reais').parentElement.textContent)).toBe(true);

    await openPage(user, 'Visão geral');
    expect(/R\$\s*570,00/.test(screen.getByText('Orçamento previsto').parentElement.textContent)).toBe(true);
    expect(/R\$\s*436,00/.test(screen.getByText('Gastos registrados').parentElement.textContent)).toBe(true);
  });

  it('AC-ORCAMENTO-05: inclui somente o custo preferencial não duplicado no previsto geral', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      trip: { budgetCurrency: 'BRL', travelers: ['Ana', 'Bia'] },
      budgets: [{ id: 'budget-1', name: 'Deslocamento registrado', estimated: '25', actual: '', currency: 'BRL' }],
      localMovements: [
        { id: 'preferred', routeKey: 'route', name: 'Trajeto principal', from: 'Hotel', to: 'Museu', preferred: true, includeInBudget: true, linkedBudgetId: 'budget-1', priceTotal: '100', currency: 'BRL' },
        { id: 'alternative', routeKey: 'route', name: 'Alternativa', from: 'Hotel', to: 'Museu', preferred: false, includeInBudget: true, priceTotal: '200', currency: 'BRL' },
      ],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Orçamento');
    const plannedTotal = screen.getByText('Previsto em reais').closest('div');
    expect(plannedTotal.textContent).toContain('25,00');
    expect(plannedTotal.textContent).not.toContain('225,00');
  });

  it('AC-RESERVA-01: registra reservas manualmente e permite consultar seu status', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Reservas');

    await user.click(screen.getByRole('button', { name: 'Adicionar reserva' }));
    await submitForm(user, { 'Nome da reserva': 'Ingresso do museu' });

    expect(screen.getByRole('heading', { name: 'Ingresso do museu' })).toBeTruthy();
    expect(screen.getByText('A decidir')).toBeTruthy();
  });

  it('AC-CHECKLIST-01: permite concluir tarefas e exibe o progresso atualizado', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Checklists');
    await user.click(screen.getByRole('checkbox', { name: /Verificar validade do passaporte/ }));

    expect(screen.getByText('1 de 6 concluídas')).toBeTruthy();
  });

  it('AC-DIALOGO-01: confirma ou cancela remoção de etapa e preserva registros relacionados', async () => {
    seedLegacyStay();
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    const remove = screen.getByRole('button', { name: 'Remover etapa Londres' });
    await user.click(remove);
    let dialog = screen.getByRole('dialog', { name: 'Remover etapa' });
    expect(dialog.textContent).toContain('Os demais dados não serão apagados. 1 registro(s) relacionado(s) serão mantidos e poderão ficar sem etapa correspondente.');
    expect(document.activeElement.textContent).toBe('Cancelar');
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(remove);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stops).toHaveLength(1);
    await user.click(remove);
    dialog = screen.getByRole('dialog', { name: 'Remover etapa' });
    await user.click(within(dialog).getByRole('button', { name: 'Remover' }));
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.stops).toHaveLength(0);
    expect(saved.stays).toHaveLength(1);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Cronograma', level: 1 })));
  });

  it('AC-DIALOGO-01: edição de checklist cancela, valida e salva o texto', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Checklists');
    const edit = screen.getByRole('button', { name: /Editar tarefa Verificar validade do passaporte/ });
    await user.click(edit);
    let dialog = screen.getByRole('dialog', { name: 'Editar tarefa' });
    const input = within(dialog).getByRole('textbox', { name: 'Nome da tarefa' });
    await user.clear(input);
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(within(dialog).getByRole('alert').textContent).toBe('Informe o nome da tarefa.');
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(edit);
    await user.click(edit);
    dialog = screen.getByRole('dialog', { name: 'Editar tarefa' });
    await user.clear(within(dialog).getByRole('textbox'));
    await user.type(within(dialog).getByRole('textbox'), '  Passaporte revisado  ');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByText('Passaporte revisado')).toBeTruthy();
  });

  it('AC-DIALOGO-01: editar lugar mantém o foco no formulário e Escape devolve o foco sem salvar', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Lugares e atividades');
    const edit = screen.getAllByRole('button', { name: /^Editar / })[0];
    await user.click(edit);
    const dialog = screen.getByRole('dialog');
    expect(edit.closest('[inert]')).toBeTruthy();
    expect(document.activeElement).toBe(within(dialog).getByRole('textbox', { name: 'Nome' }));
    const close = within(dialog).getByRole('button', { name: 'Fechar' });
    close.focus();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    await user.tab();
    expect(document.activeElement).toBe(close);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(edit.closest('[inert]')).toBeNull();
    expect(document.activeElement).toBe(edit);
  });

  it('AC-DIALOGO-01: remoção de registro exige confirmação e permite cancelar', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Lugares e atividades');
    const button = screen.getAllByRole('button', { name: /Remover / })[0];
    const label = button.getAttribute('aria-label');
    await user.click(button);
    let dialog = screen.getByRole('dialog', { name: 'Remover item' });
    expect(dialog.textContent).toContain('Esta ação não pode ser desfeita.');
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByRole('button', { name: label })).toBeTruthy();
    await user.click(button);
    dialog = screen.getByRole('dialog', { name: 'Remover item' });
    await user.click(within(dialog).getByRole('button', { name: 'Remover' }));
    expect(screen.queryByRole('button', { name: label })).toBeNull();
  });

  it('AC-CHECKLIST-02: adiciona tarefas às listas escolhidas sem aceitar nomes vazios', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Checklists');
    const prep = screen.getByRole('heading', { name: 'Pré-viagem' }).closest('section');
    const packing = screen.getByRole('heading', { name: 'Bagagem' }).closest('section');
    const prepButton = within(prep).getByRole('button', { name: 'Adicionar' });
    await user.click(prepButton);
    let dialog = screen.getByRole('dialog', { name: 'Adicionar tarefa' });
    let input = within(dialog).getByRole('textbox', { name: 'Nome da tarefa' });
    expect(document.activeElement).toBe(input);
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar' }));
    expect(within(dialog).getByRole('alert').textContent).toBe('Informe o nome da tarefa.');
    await user.type(input, '   ');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar' }));
    expect(within(dialog).getByRole('alert').textContent).toBe('Informe o nome da tarefa.');
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).prepTasks.some((task) => !task.text.trim())).toBe(false);
    await user.clear(input);
    await user.type(input, '  Comprar cadeado  ');
    await user.keyboard('{Enter}');
    expect(within(prep).getByText('Comprar cadeado')).toBeTruthy();
    expect(within(packing).queryByText('Comprar cadeado')).toBeNull();
    expect(document.activeElement).toBe(prepButton);

    await user.click(within(packing).getByRole('button', { name: 'Adicionar' }));
    dialog = screen.getByRole('dialog', { name: 'Adicionar tarefa' });
    input = within(dialog).getByRole('textbox', { name: 'Nome da tarefa' });
    await user.type(input, 'Separar casaco');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar' }));
    expect(within(packing).getByText('Separar casaco')).toBeTruthy();
    expect(within(prep).queryByText('Separar casaco')).toBeNull();
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(saved.prepTasks.find((task) => task.text === 'Comprar cadeado').category).toBe('Preparação');
    expect(saved.packingTasks.find((task) => task.text === 'Separar casaco').category).toBe('Bagagem');
  });

  it('AC-CHECKLIST-02: cancela e fecha pelo teclado mantendo o foco dentro do diálogo', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Checklists');
    const panel = screen.getByRole('heading', { name: 'Bagagem' }).closest('section');
    const button = within(panel).getByRole('button', { name: 'Adicionar' });
    await user.click(button);
    let dialog = screen.getByRole('dialog', { name: 'Adicionar tarefa' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Nome da tarefa' }), 'Não salvar');
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(within(panel).queryByText('Não salvar')).toBeNull();
    expect(document.activeElement).toBe(button);

    await user.click(button);
    dialog = screen.getByRole('dialog', { name: 'Adicionar tarefa' });
    expect(panel.closest('[inert]')).toBeTruthy();
    const close = within(dialog).getByRole('button', { name: 'Fechar' });
    const submit = within(dialog).getByRole('button', { name: 'Adicionar' });
    close.focus();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(submit);
    await user.tab();
    expect(document.activeElement).toBe(close);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Adicionar tarefa' })).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('AC-DOCUMENTOS-01: registra uma nota e deixa explícito que o app não envia arquivos', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Documentos e notas');

    expect(screen.getByText(/O app não faz upload de arquivos/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Adicionar nota' }));
    await submitForm(user, { Título: 'Apólice do seguro' });

    expect(screen.getByRole('heading', { name: 'Apólice do seguro' })).toBeTruthy();
  });

  it('AC-PDF-01: delega a exportação à impressão do navegador', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Exportar PDF/ }));

    expect(window.print).toHaveBeenCalledOnce();
  });

  it('AC-PDF-02: prepara o documento completo ao imprimir de qualquer seção e remove depois', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await openPage(user, 'Cronograma');
    expect(container.querySelector('.trip-print')).toBeNull();
    fireEvent(window, new Event('beforeprint'));
    const document = container.querySelector('.trip-print');
    expect(document).toBeTruthy();
    expect(within(document).getByText('Cronograma da viagem')).toBeTruthy();
    expect(within(document).getByText('Voo de ida')).toBeTruthy();
    expect(document.querySelector('input, textarea, select, button')).toBeNull();
    const printStyles = readFileSync('src/assets/styles.css', 'utf8').split('@media print')[1];
    expect(printStyles).toMatch(/\.modal-backdrop\s*\{[^}]*display:\s*none/);
    fireEvent(window, new Event('afterprint'));
    expect(container.querySelector('.trip-print')).toBeNull();
  });

  it('AC-HOSPEDAGEM-04: preserva país antigo por extenso e cidade ao editar hospedagem', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      stops: [],
      stays: [{ id: 'legacy', name: 'Hotel antigo', country: 'França', city: 'Paris' }],
    }));
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Hospedagens');
    await user.click(screen.getByRole('button', { name: 'Editar Hotel antigo' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByLabelText('País', { exact: false }).value).toBe('França');
    expect(within(dialog).getByLabelText('Cidade', { exact: false }).value).toBe('Paris');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).stays[0]).toMatchObject({ country: 'França', city: 'Paris' });
  });

  it('AC-CRONO-09 / AC-HOSPEDAGEM-04: carrega cidades em etapa aberta e permite tentar novamente sem perder a seleção', async () => {
    let finish;
    const data = Object.fromEntries(fallbackEuropeanLocations.countries.map(({ code }) => [code, ['Cidade exemplo']]));
    data.fr = ['Lille'];
    const fetch = vi.fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    render(<App />);
    await openPage(user, 'Cronograma');
    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));
    const dialog = screen.getByRole('dialog');
    expect((await within(dialog).findByRole('alert')).textContent).toContain('lista local é limitada');
    await user.selectOptions(within(dialog).getByLabelText('País'), 'fr');
    await user.selectOptions(within(dialog).getByLabelText('Cidade'), 'Paris');
    await user.click(within(dialog).getByRole('button', { name: 'Tentar novamente' }));
    expect(within(dialog).getByRole('status').textContent).toMatch(/Carregando/);
    await act(async () => finish({ ok: true, json: async () => data }));
    expect(await within(dialog).findByRole('option', { name: 'Lille' })).toBeTruthy();
    expect(within(dialog).getByLabelText('Cidade').value).toBe('Paris');
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/european-cities.json', '/european-cities.json']);
    await user.selectOptions(within(dialog).getByLabelText('País'), 'pt');
    expect(within(dialog).queryByRole('option', { name: 'Lille' })).toBeNull();
    expect(within(dialog).getByLabelText('Cidade').value).toBe('');
  });
});
