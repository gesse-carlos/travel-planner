import { describe, expect, it } from 'vitest';
import {
  documentFormConfig,
  reservationFormConfig,
  validateDocument,
  validateReservation,
} from './recordForms.js';

describe('formulários de documentos e reservas', () => {
  it('AC-DOCUMENTOS-01 AC-DOCUMENTOS-02: mantém os campos de referência sem upload', () => {
    expect(documentFormConfig.fields.map((field) => field.name)).toEqual(['name', 'type', 'related', 'link', 'notes']);
    expect(documentFormConfig.fields.some((field) => field.type === 'file')).toBe(false);
    expect(validateDocument({ name: '  Seguro  ' })).toBe('');
    expect(validateDocument({ name: '   ' })).toMatch(/título/);
  });

  it('AC-RESERVA-01 AC-RESERVA-02: valida o intervalo e preserva os campos manuais', () => {
    expect(reservationFormConfig.fields.map((field) => field.name)).toEqual([
      'name', 'type', 'destination', 'date', 'endDate', 'price', 'currency', 'status', 'link', 'notes',
    ]);
    expect(validateReservation({ date: '2027-11-29', endDate: '2027-11-30', price: '20' })).toBe('');
    expect(validateReservation({ date: '2027-11-30', endDate: '2027-11-29' })).toMatch(/data final/);
    expect(validateReservation({ price: '-1' })).toMatch(/negativo/);
  });
});
