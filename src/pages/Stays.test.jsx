import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { renderStays } from './Stays.jsx';

afterEach(cleanup);

describe('indicadores de país das hospedagens', () => {
  it('AC-HOSPEDAGEM-02: mostra o país informado ou o destino inequívoco e não inventa bandeiras', () => {
    const destinations = [
      { id: 'london', city: 'Londres', name: 'Londres', country: 'uk', type: 'destination' },
      { id: 'paris-fr', city: 'Paris', name: 'Paris', country: 'fr', type: 'destination' },
      { id: 'paris-it', city: 'Paris', name: 'Paris', country: 'it', type: 'destination' },
      { id: 'flight', city: 'Voo', name: 'Voo', country: 'it', type: 'flight' },
    ];
    const stays = [
      { id: 1, name: 'País informado', city: 'Londres', country: 'França' },
      { id: 2, name: 'Destino associado', city: ' londres ' },
      { id: 6, name: 'Código GB salvo', city: 'Londres', country: 'gb' },
      { id: 3, name: 'Cidade ambígua', city: 'Paris' },
      { id: 4, name: 'País fora da Europa', city: 'Londres', country: 'Afeganistão' },
      { id: 5, name: 'Local desconhecido', city: 'Voo' },
    ];
    render(renderStays({
      state: { stays }, stopDates: destinations, destinationStops: destinations,
      dateConflicts: [], openForm: () => {}, removeItem: () => {}, updateStayDates: () => {},
    }));

    const card = (name) => screen.getByRole('heading', { name }).closest('article');
    expect(within(card('País informado')).getByRole('img', { name: 'Bandeira de França' })).toBeTruthy();
    expect(within(card('Destino associado')).getByRole('img', { name: 'Bandeira de Reino Unido' })).toBeTruthy();
    expect(within(card('Código GB salvo')).getByRole('img', { name: 'Bandeira de Reino Unido' }).tagName.toLowerCase()).toBe('svg');
    for (const name of ['Cidade ambígua', 'País fora da Europa', 'Local desconhecido']) {
      expect(within(card(name)).queryByRole('img')).toBeNull();
      expect(card(name).querySelector('.record-icon svg[aria-hidden="true"]')).toBeTruthy();
    }
  });

  it('AC-HOSPEDAGEM-06: preserva quebras, espaços e linhas vazias nas notas sem interpretar HTML', () => {
    const notes = 'Check-in:  15h\n\n  Estação próxima\n<img src=x onerror=alert(1)>';
    render(renderStays({
      state: { stays: [{ id: 1, name: 'Hotel', city: 'Paris', notes }], localMovements: [] },
      stopDates: [], destinationStops: [], dateConflicts: [],
      openForm: () => {}, removeItem: () => {}, updateStayDates: () => {},
    }));
    const card = screen.getByRole('heading', { name: 'Hotel' }).closest('article');
    const note = card.querySelector('.record-content > p');
    expect(note.textContent).toBe(notes);
    expect(note.children).toHaveLength(0);
    expect(readFileSync('src/assets/styles.css', 'utf8')).toMatch(/\.record-content p\s*\{[^}]*white-space:\s*pre-wrap\s*;/);
  });
});
