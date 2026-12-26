import { getMovementBudgetSummary } from './movements.js';

export const getBudgetBrlAmount = (item = {}, field) => {
  const amountField = item.currency === 'BRL' ? field : `${field}Brl`;
  const amount = Number(item[amountField]);
  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
};

export const getBudgetTotals = (items = []) => items.reduce((totals, item) => ({
  planned: totals.planned + getBudgetBrlAmount(item, 'estimated'),
  actual: totals.actual + getBudgetBrlAmount(item, 'actual'),
}), { planned: 0, actual: 0 });

// Only people listed as travelers are passengers. Shared-trip members may help
// plan the trip without traveling and therefore must not change cost totals.
export const getBudgetTravelerCount = (state = {}) => Math.max(1, state.trip?.travelers?.length || 0);

export const getBudgetSummary = (state = {}) => {
  const entries = getBudgetTotals(state.budgets);
  const travelerCount = getBudgetTravelerCount(state);
  const movements = getMovementBudgetSummary(state, travelerCount);
  const planned = entries.planned + movements.total;

  return {
    ...entries,
    planned,
    travelerCount,
    movementItems: movements.items,
    movementTotal: movements.total,
    balance: planned - entries.actual,
  };
};
