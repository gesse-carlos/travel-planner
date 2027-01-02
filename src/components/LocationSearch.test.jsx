import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LocationSearch, { getLocationSearchResults } from './LocationSearch.jsx';

describe('busca de cidades', () => {
  it('CRON-01 / AC-HOSPEDAGEM-04: normaliza acentos, prioriza exata/início e limita a vinte resultados', () => {
    const cities = ['Évora', 'Evora Nova', 'Veneza', 'Paris', ...Array.from({ length: 30 }, (_, index) => `Evora ${index}`)];
    const results = getLocationSearchResults({ cities, query: 'evora' });
    expect(results[0]).toBe('Évora');
    expect(results).toHaveLength(20);
    expect(getLocationSearchResults({ cities, usedCities: ['Paris'], query: '' })).toEqual(['Paris']);
  });

  it('CRON-01 / AC-LAYOUT-01: seleciona uma sugestão por teclado sem submeter o formulário', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<form onSubmit={(event) => event.preventDefault()}><LocationSearch field={{ name: 'city', label: 'Cidade' }} value="" onChange={onChange} cities={['Paris', 'Parma']} /><button type="submit">Salvar</button></form>);
    const input = screen.getByRole('combobox', { name: 'Cidade' });
    await user.click(input);
    await user.type(input, 'pa');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('city', 'Paris');
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.keyDown(input, { key: 'Escape' });
  });
});
