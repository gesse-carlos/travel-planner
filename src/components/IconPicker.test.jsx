import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProfileIconDialog from './ProfileIconDialog.jsx';
import FormModal from './FormModal.jsx';
import { ChosenIcon, profileIcons } from './IconPicker.jsx';

afterEach(cleanup);

describe('ícones de perfil e viagem', () => {
  it('AC-ICONES-01: seleciona e pré-visualiza perfil, preserva erro e salva a escolha', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValueOnce(new Error('erro de rede')).mockResolvedValueOnce();
    const onClose = vi.fn();
    render(<ProfileIconDialog value="" onSave={onSave} onClose={onClose} />);
    await user.click(screen.getByRole('radio', { name: 'Coração' }));
    expect(screen.getByRole('radio', { name: 'Coração' }).checked).toBe(true);
    expect(screen.getByText('Prévia:').querySelector('svg')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    expect((await screen.findByRole('alert')).textContent).toContain('erro de rede');
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    expect(onSave).toHaveBeenLastCalledWith({ icon: 'heart', photo: null, useExistingPhoto: false, displayName: '' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('AC-FOTO-01: seleciona foto e permite voltar ao ícone padrão', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue();
    render(<ProfileIconDialog value={{ photoPath: 'me/old.png' }} onSave={onSave} onClose={vi.fn()} />);
    expect(screen.getByText('Foto atual selecionada')).toBeTruthy();
    const file = new File(['image'], 'foto.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText(/Ou escolha uma foto/), file);
    expect(screen.getByText('Foto selecionada: foto.png')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    expect(onSave).toHaveBeenLastCalledWith({ icon: '', photo: file, useExistingPhoto: false, displayName: '' });
    await user.click(screen.getByRole('radio', { name: 'Aa Padrão' }));
    await user.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    expect(onSave).toHaveBeenLastCalledWith({ icon: '', photo: null, useExistingPhoto: false, displayName: '' });
  });

  it('AC-PERFIL-01: permite alcançar o seletor de foto pelo teclado e informa o arquivo', async () => {
    const user = userEvent.setup();
    render(<ProfileIconDialog onSave={vi.fn()} onClose={vi.fn()} />);
    const input = screen.getByLabelText(/Ou escolha uma foto/);
    expect(input.type).toBe('file');
    expect(input.getAttribute('aria-describedby')).toBe('profile-photo-status');
    expect(screen.getByText('Nenhum arquivo selecionado')).toBeTruthy();
    for (let i = 0; i < 10 && document.activeElement !== input; i += 1) await user.tab();
    expect(document.activeElement).toBe(input);
    await user.upload(input, new File(['image'], 'nome-longo.png', { type: 'image/png' }));
    expect(screen.getByText('Foto selecionada: nome-longo.png')).toBeTruthy();
  });

  it('AC-ICONES-02: seleciona o ícone da viagem junto com o nome', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<FormModal modal={{ kind: 'trip', title: 'Editar viagem', item: { name: 'Teste' }, fields: [{ name: 'name', label: 'Nome da viagem' }] }} onClose={vi.fn()} onSave={onSave} />);
    await user.click(screen.getByRole('radio', { name: 'Trem' }));
    expect(screen.getByText('Prévia:').querySelector('svg')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(onSave).toHaveBeenCalledWith({ name: 'Teste', icon: 'train' });
  });

  it('AC-ICONES-01: valores antigos ou desconhecidos mantêm fallback', () => {
    const { container, rerender } = render(<ChosenIcon value="desconhecido" options={profileIcons} fallback="V" className="profile-avatar" />);
    expect(container.textContent).toBe('V');
    rerender(<ChosenIcon value="heart" options={profileIcons} fallback="V" className="profile-avatar" />);
    expect(container.querySelector('svg')).toBeTruthy();
  });
});
