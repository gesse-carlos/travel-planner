import { describe, expect, it } from 'vitest';
import { getMonthCalendar, getMonthStartDate, getTripEndDate } from './itineraryDates.js';

describe('regras de datas do roteiro', () => {
  it('gera o calendário mensal com virada de ano e semana iniciando na segunda', () => {
    const calendar = getMonthCalendar('2027-12-31', 1);

    expect(calendar.label).toMatch(/janeiro de 2028/i);
    expect(calendar.rows.at(-1)).toBe('2028-01-31');
    expect(calendar.rows.slice(0, 5)).toEqual([null, null, null, null, null]);
  });

  it('calcula o início do mês e o fim da viagem sem depender do fuso local', () => {
    expect(getMonthStartDate('2028-01-31', -1)).toBe('2027-12-01');
    expect(getTripEndDate('2028-02-27', 3)).toBe('2028-02-29');
  });
});
