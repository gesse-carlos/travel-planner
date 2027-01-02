import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

  it('AC-TEMA-02: aplica a paleta escura ao fundo, superfícies e realces sem alterar as cores claras', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/assets/styles.css'), 'utf8');
    expect(css).toMatch(/--dark-background:\s*#0B110D;/i);
    expect(css).toMatch(/--dark-surface:\s*#162A2E;/i);
    expect(css).toMatch(/--dark-raised:\s*#53627A;/i);
    expect(css).toMatch(/body\s*\{[^}]*background:\s*light-dark\(#f5f4ed,\s*var\(--dark-background\)\)/);
    expect(css).toMatch(/--paper:\s*light-dark\(#fffefa,\s*var\(--dark-surface\)\)/);
    expect(css).toMatch(/--wash:\s*light-dark\(#f1f2e9,\s*var\(--dark-raised\)\)/);
    expect(css).toMatch(/\.topbar\s*\{[^}]*background:\s*light-dark\(rgba\(251,250,246,\.74\),\s*var\(--dark-surface\)\)/);
    expect(css).toMatch(/\.nav-link\.active\s*\{[^}]*background:\s*light-dark\(#e9eee5,\s*var\(--dark-raised\)\)/);
    expect(css).toMatch(/@media screen\s*\{\s*:root\[data-theme="dark"\]\s*\{\s*color-scheme:\s*dark;/);

    const value = (name) => css.match(new RegExp(`--${name}:\\s*#([\\da-f]{6});`, 'i'))[1];
    const luminance = (value) => {
      const hex = value.replace('#', '');
      return [0, 2, 4].map((offset) => {
        const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
    };
    const raised = luminance(value('dark-raised'));
    for (const name of ['dark-text', 'dark-muted', 'dark-danger']) {
      expect((luminance(value(name)) + 0.05) / (raised + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('AC-TEMA-01 AC-TEMA-02 AC-LAYOUT-01 / NOVO-RD-04: mantém texto, foco, seleção e progresso distinguíveis nos dois temas', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/assets/styles.css'), 'utf8');
    const luminance = (value) => {
      const hex = value.replace('#', '');
      return [0, 2, 4].map((offset) => {
        const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
    };
    const contrast = (foreground, background) => {
      const first = luminance(foreground);
      const second = luminance(background);
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    };

    expect(css).toContain('light-dark(#68766c, var(--dark-muted))');
    expect(css).toContain('light-dark(#6b786e, var(--dark-muted))');
    expect(css).toContain('light-dark(#5f6e63, var(--dark-muted))');
    expect(css).toContain('light-dark(#5b6b60, var(--dark-muted))');
    expect(css).toContain('outline: 3px solid light-dark(#8a4d1e, #f2c56d)');
    expect(css).toContain('background: light-dark(#568060, #d8f2d4)');
    expect(css).toContain('border-color: light-dark(#9ab19a, #b7d2c1)');

    expect(contrast('#68766c', '#fffefa')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#6b786e', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#5f6e63', '#f9f8f4')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#5b6b60', '#f0f3ec')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#8a4d1e', '#e8eee5')).toBeGreaterThanOrEqual(3);
    expect(contrast('#f2c56d', '#53627a')).toBeGreaterThanOrEqual(3);
    expect(contrast('#568060', '#edf0e9')).toBeGreaterThanOrEqual(3);
    expect(contrast('#d8f2d4', '#53627a')).toBeGreaterThanOrEqual(3);
  });
});
