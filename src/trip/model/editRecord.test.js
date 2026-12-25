import { expect, it } from 'vitest';
import { mergeRecordEdit, stopFormValues } from './editRecord.js';

it('AC-CLOUD-05: preserva edições independentes, inclusões e remoções de campos remotos', () => {
  const original = { id: 2, name: 'A', notes: 'a', city: 'Roma', waypoints: ['B'] };
  const latest = { id: 2, name: 'A', notes: 'b', favorite: true, waypoints: ['C'] };
  expect(mergeRecordEdit(original, { ...original, name: 'B', waypoints: ['B'] }, latest))
    .toEqual({ ...latest, name: 'B' });
  expect(latest.name).toBe('A');
});

it('AC-CLOUD-05: aceita mudanças iguais e bloqueia edição divergente ou registro removido', () => {
  const original = { name: 'A' };
  expect(mergeRecordEdit(original, { name: 'B' }, { name: 'B' })).toEqual({ name: 'B' });
  expect(() => mergeRecordEdit(original, { name: 'B' }, { name: 'C' })).toThrow(/mesmo campo/);
  expect(() => mergeRecordEdit(original, { name: 'B' }, null)).toThrow(/removido/);
});

it('AC-CLOUD-05: compara datas derivadas sem perder o novo período da etapa', () => {
  const state = { stops: [{ id: 1, name: 'Pisa' }] };
  const at = (date) => stopFormValues(state, [{ id: 1, startDate: date, endDate: date }], 1);
  const original = at('2027-01-01');
  const latest = at('2027-01-02');
  expect(mergeRecordEdit(original, { ...original, name: 'Pisa 2' }, latest))
    .toEqual({ ...latest, name: 'Pisa 2' });
});
