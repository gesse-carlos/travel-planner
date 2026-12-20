import { describe, expect, it } from 'vitest';
import { findStayStop, stayFitsStop } from './stayDates.js';

describe('comparação de hospedagens', () => {
  const london = { id: 'london', type: 'destination', city: 'Londres', country: 'uk', start: '2027-11-27', end: '2027-11-29', checkOut: '2027-11-30' };
  const paris = { id: 'paris', type: 'destination', city: 'Paris', country: 'fr', start: '2027-11-30', end: '2027-12-03' };
  const stay = { city: 'Londres', country: 'Reino Unido', checkIn: '2027-11-27', checkOut: '2027-11-30' };

  it('AC-CRONO-08: aceita check-out no início da próxima etapa e sinaliza datas ou local incorretos', () => {
    expect(findStayStop([london, paris], stay)).toBe(london);
    expect(stayFitsStop(stay, london)).toBe(true);
    expect(stayFitsStop({ ...stay, checkOut: '2027-12-01' }, london)).toBe(false);
    expect(stayFitsStop({ ...stay, checkIn: '2027-11-26' }, london)).toBe(false);
    expect(stayFitsStop({ ...stay, checkIn: '2027-11-29', checkOut: '2027-11-28' }, london)).toBe(false);
    expect(findStayStop([london, paris], { ...stay, city: 'Paris', country: 'Reino Unido' })).toBeUndefined();
    expect(findStayStop([london, paris], { ...stay, city: 'Oxford' })).toBeUndefined();
    expect(stayFitsStop({ ...stay, city: 'Paris', checkIn: '2027-11-30', checkOut: '2027-12-04' }, paris)).toBe(true);
  });

  it('AC-CRONO-08: seleciona a visita correta quando o mesmo destino aparece mais de uma vez', () => {
    const later = { ...london, id: 'later', start: '2027-12-10', end: '2027-12-12', checkOut: '2027-12-13' };
    expect(findStayStop([london, later], { ...stay, checkIn: '2027-12-10', checkOut: '2027-12-13' })).toBe(later);
  });
});
