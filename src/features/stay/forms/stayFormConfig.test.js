import { describe, expect, it } from 'vitest';
import { createStayFormConfig } from './stayFormConfig.js';

describe('formulário de hospedagem', () => {
  it('AC-HOSPEDAGEM-04 AC-HOSPEDAGEM-07: mantém campos legados e opções dinâmicas', () => {
    const config = createStayFormConfig({ europeanLocations: { countries: [{ code: 'gb', name: 'Reino Unido' }], cities: { gb: ['Londres'] } } });
    expect(config.fields.map((field) => field.name)).toEqual([
      'name', 'country', 'city', 'address', 'checkIn', 'checkOut', 'nights', 'price', 'currency', 'status', 'link', 'notes',
    ]);
    expect(config.fields.find((field) => field.name === 'country').options()).toEqual([{ value: 'gb', label: 'Reino Unido' }]);
    expect(config.fields.find((field) => field.name === 'city').options({ country: 'gb' })).toEqual([{ value: 'Londres', label: 'Londres' }]);
  });
});
