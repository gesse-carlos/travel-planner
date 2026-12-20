import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import ThemeControl from './ThemeControl.jsx';

describe('tema da interface', () => {
  let media;

  beforeEach(() => {
    localStorage.clear();
    media = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('matchMedia', vi.fn(() => media));
  });

  afterEach(() => {
    cleanup();
    document.documentElement.removeAttribute('data-theme');
    vi.unstubAllGlobals();
  });

  it('AC-TEMA-01: alterna por controle acessível e restaura a escolha sem alterar dados da viagem', () => {
    localStorage.setItem('rota-trip-planner-v1', '{"trip":{"name":"Viagem"}}');
    const app = render(<ThemeControl />);
    expect(document.documentElement.dataset.theme).toBe('light');
    fireEvent.click(screen.getByRole('button', { name: 'Modo escuro', pressed: false }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('rota-interface-theme')).toBe('dark');
    expect(localStorage.getItem('rota-trip-planner-v1')).toBe('{"trip":{"name":"Viagem"}}');
    app.unmount();
    render(<ThemeControl />);
    expect(screen.getByRole('button', { name: 'Modo escuro', pressed: true })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Modo escuro' }));
    expect(localStorage.getItem('rota-interface-theme')).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('AC-TEMA-01: segue o sistema até uma escolha explícita e respeita a escolha salva', () => {
    media.matches = true;
    const app = render(<ThemeControl />);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('rota-interface-theme')).toBeNull();
    const onChange = media.addEventListener.mock.calls[0][1];
    act(() => onChange({ matches: false }));
    expect(document.documentElement.dataset.theme).toBe('light');
    act(() => onChange({ matches: true }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Modo escuro' }));
    act(() => onChange({ matches: true }));
    expect(document.documentElement.dataset.theme).toBe('light');
    app.unmount();
    render(<ThemeControl />);
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('AC-TEMA-01: informa quando a preferência não pode ser salva', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('indisponível'); });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<ThemeControl />);
    fireEvent.click(screen.getByRole('button', { name: 'Modo escuro' }));
    expect(screen.getByRole('status').textContent).toMatch(/não foi possível salvar/i);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
