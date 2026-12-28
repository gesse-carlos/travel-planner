import { describe, expect, it } from 'vitest';
import { buildStayDateUpdate } from './stayActions.js';

describe('ações de hospedagem', () => {
  it('AC-CRONO-08 AC-HOSPEDAGEM-07: atualiza o período e recalcula as diárias sem apagar campos legados', () => {
    const stay = { id: 'stay-1', name: 'Hotel', notes: 'manter', checkIn: '2027-11-25', checkOut: '2027-11-26', nights: 1 };
    expect(buildStayDateUpdate(stay, { start: '2027-11-27', end: '2027-11-29' })).toEqual({
      ...stay, checkIn: '2027-11-27', checkOut: '2027-11-30', nights: 3,
    });
  });
});
