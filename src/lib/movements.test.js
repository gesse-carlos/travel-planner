import { describe, expect, it } from 'vitest';
import {
  buildGoogleMapsUrl,
  getMatchingMovements,
  getMatchingMovementLegs,
  getMovementBudgetValue,
  getMovementTotal,
  getPreferredMovements,
  getSuggestedStay,
  getTransferSuggestions,
  locationsMatch,
} from '../features/transport/domain/movementRules.js';

describe('deslocamentos centralizados', () => {
  it('AC-TRANSPORTE-02: sugere hospedagem pela cidade e período e mantém comparação sem acento', () => {
    const stays = [
      { id: 'old', city: 'Paris', name: 'Hospedagem antiga', checkIn: '2027-01-01', checkOut: '2027-01-03' },
      { id: 'current', city: 'PARÍS', name: 'Hospedagem atual', address: 'Rue de Paris', checkIn: '2027-01-03', checkOut: '2027-01-06' },
    ];
    expect(getSuggestedStay(stays, { city: 'Paris', date: '2027-01-04' }).id).toBe('current');
    expect(locationsMatch('  Rua São João ', 'rua sao joao')).toBe(true);
  });

  it('AC-TRANSPORTE-03: reutiliza alternativas sem duplicar o trajeto preferencial', () => {
    const movements = [
      { id: 'walk', routeKey: 'stay-activity', from: 'Hotel', to: 'Museu', preferred: false },
      { id: 'bus', routeKey: 'stay-activity', from: 'hotel', to: 'museu', preferred: true },
      { id: 'other', routeKey: 'other', from: 'Museu', to: 'Restaurante', preferred: true },
    ];
    expect(getMatchingMovements(movements, 'Hotel', 'Museu')).toHaveLength(2);
    expect(getPreferredMovements(movements).map((item) => item.id)).toEqual(['bus', 'other']);
  });

  it('AC-TRANSPORTE-03: reconhece trechos consecutivos sem alterar o registro ou seu custo', () => {
    const movement = { id: 'route', from: 'Hotel', waypoints: ['Torre', 'Museu'], to: 'Hotel', priceTotal: '25' };
    expect(getMatchingMovements([movement], 'Torre', 'Museu')).toEqual([]);
    expect(getMatchingMovementLegs([movement], 'Torre', 'Museu')).toEqual([{ ...movement, isRouteSegment: true }]);
    expect(getMatchingMovementLegs([movement], 'Museu', 'Torre')).toEqual([]);
    expect(movement.isRouteSegment).toBeUndefined();
  });

  it('AC-TRANSPORTE-04: inclui custos em reais ou equivalentes informados e exclui trajetos vinculados', () => {
    expect(getMovementTotal({ pricePerPerson: '12' }, 3)).toBe(36);
    expect(getMovementBudgetValue({
      includeInBudget: true, currency: 'EUR', priceTotal: '20', exchangeCurrency: 'BRL', exchangeRate: '5.5',
    }, 'BRL', 2)).toBe(0);
    expect(getMovementBudgetValue({
      includeInBudget: true, currency: 'EUR', exchangeCurrency: 'BRL', exchangeRate: '5.5', priceTotal: '20', budgetAmountBrl: '110',
    }, 'BRL')).toBe(110);
    expect(getMovementBudgetValue({ includeInBudget: true, currency: 'BRL', priceTotal: '20' }, 'EUR')).toBe(0);
    expect(getMovementBudgetValue({ includeInBudget: true, linkedBudgetId: 'budget-1', priceTotal: '20' }, 'BRL')).toBe(0);
  });

  it('AC-TRANSPORTE-05: deriva deslocamentos complementares dos transportes cadastrados', () => {
    const suggestions = getTransferSuggestions({
      transports: [
        { id: 'train-1', from: 'Paris', to: 'Amsterdam', arrivalPoint: 'Amsterdam Centraal', arrivalPointType: 'Estação ferroviária', date: '2027-05-04' },
        { id: 'train-2', from: 'Amsterdam', to: 'Brussels', departurePoint: 'Amsterdam Centraal', departurePointType: 'Estação ferroviária', date: '2027-05-06' },
      ],
      stays: [{ id: 'hotel-1', name: 'Hotel Canal', city: 'Amsterdam', address: 'Canal Street', checkIn: '2027-05-04', checkOut: '2027-05-06' }],
    });
    expect(suggestions).toEqual([
      expect.objectContaining({ type: 'arrival', from: 'Amsterdam Centraal', to: 'Canal Street', pointType: 'Estação ferroviária', date: '2027-05-04' }),
      expect.objectContaining({ type: 'departure', from: 'Canal Street', to: 'Amsterdam Centraal', pointType: 'Estação ferroviária', date: '2027-05-06' }),
    ]);
  });

  it('AC-TRANSPORTE-06: gera links externos com os locais fornecidos', () => {
    expect(buildGoogleMapsUrl('London Heathrow', 'Hotel London')).toContain('origin=London%20Heathrow');
    expect(buildGoogleMapsUrl('London Heathrow', 'Hotel London')).toContain('destination=Hotel%20London');
    expect(buildGoogleMapsUrl('', 'Hotel London')).toContain('/search/?api=1&query=Hotel%20London');
  });
});
