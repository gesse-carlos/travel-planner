import { describe, expect, it } from 'vitest';
import { getBudgetSummary, getBudgetTravelerCount, getBudgetTotals } from './budget.js';

describe('AC-ORCAMENTO-01: totais compartilhados do orçamento', () => {
  it('AC-ORCAMENTO-01: soma somente equivalentes válidos em BRL e preserva o caso vazio', () => {
    expect(getBudgetTotals()).toEqual({ planned: 0, actual: 0 });
    expect(getBudgetTotals([
      { currency: 'BRL', estimated: '120', actual: '80' },
      { currency: 'EUR', estimated: '100', estimatedBrl: '520', actualBrl: '416' },
      { currency: 'EUR', estimated: '50' },
    ])).toEqual({ planned: 640, actual: 496 });
  });

  it('AC-ORCAMENTO-01: unifica despesas cadastradas e deslocamentos no total previsto', () => {
    const summary = getBudgetSummary({
      trip: { travelers: ['Ana', 'Bia'] },
      budgets: [{ currency: 'BRL', estimated: '25', actual: '5' }],
      transports: [{ includeInBudget: true, currency: 'BRL', pricePerPerson: '10' }],
    });

    expect(summary).toMatchObject({ planned: 45, actual: 5, balance: 40, travelerCount: 2 });
  });
});

describe('AC-ORCAMENTO-05: regra explícita de passageiros', () => {
  it('AC-ORCAMENTO-05: usa viajantes efetivos, nunca membros de colaboração, e mantém mínimo de um', () => {
    expect(getBudgetTravelerCount({ trip: { travelers: [] } })).toBe(1);
    expect(getBudgetTravelerCount({ trip: { travelers: ['Ana', 'Bia'] } })).toBe(2);
    expect(getBudgetTravelerCount({
      trip: { travelers: ['Ana'] },
      members: [{ user_id: 'planner-only' }, { user_id: 'traveler' }],
    })).toBe(1);
  });
});
