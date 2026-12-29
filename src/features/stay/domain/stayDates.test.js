import { describe, expect, it } from 'vitest';
import { findStayConflicts, findStayStop, stayFitsStop } from './stayDates.js';

describe('regras de datas e conciliação das hospedagens', () => {
  const london = { id: 'london', type: 'destination', city: 'Londres', country: 'uk', start: '2027-11-27', end: '2027-11-29', checkOut: '2027-11-30' };
  const paris = { id: 'paris', type: 'destination', city: 'Paris', country: 'fr', start: '2027-11-30', end: '2027-12-03' };
  const stay = { name: 'Hotel Londres', city: 'Londres', country: 'Reino Unido', checkIn: '2027-11-27', checkOut: '2027-11-30' };

  it('AC-CRONO-08: respeita limites inclusivos e o check-out da etapa', () => {
    expect(findStayStop([london, paris], stay)).toBe(london);
    expect(stayFitsStop(stay, london)).toBe(true);
    expect(stayFitsStop({ ...stay, checkOut: '2027-12-01' }, london)).toBe(false);
    expect(stayFitsStop({ ...stay, checkIn: '2027-11-26' }, london)).toBe(false);
    expect(stayFitsStop({ ...stay, checkIn: '2027-11-29', checkOut: '2027-11-28' }, london)).toBe(false);
    expect(stayFitsStop({ ...stay, city: 'Paris', checkIn: '2027-11-30', checkOut: '2027-12-04' }, paris)).toBe(true);
  });

  it('AC-CRONO-08: escolhe a ocorrência correta de um destino repetido', () => {
    const later = { ...london, id: 'later', start: '2027-12-10', end: '2027-12-12', checkOut: '2027-12-13' };
    expect(findStayStop([london, later], { ...stay, checkIn: '2027-12-10', checkOut: '2027-12-13' })).toBe(later);
  });

  it('AC-HOSPEDAGEM-07: preserva conflitos de cidade e de datas como informação para a interface', () => {
    expect(findStayConflicts([stay], [london])).toEqual([]);
    expect(findStayConflicts([{ ...stay, city: 'Oxford' }], [london])).toMatchObject([{ type: 'city', stop: null }]);
    expect(findStayConflicts([{ ...stay, checkOut: '2027-12-01' }], [london])).toMatchObject([{ type: 'dates', stop: london }]);
  });

  it('AC-CRONO-08 R15: prioriza cidade explícita mesmo quando o país diverge', () => {
    const paris = { id: 'paris', type: 'destination', city: 'Paris', country: 'fr', start: '2027-12-01', end: '2027-12-03' };
    expect(findStayStop([london, paris], { ...stay, city: 'Paris', country: 'Reino Unido' })).toBe(paris);
  });
});
