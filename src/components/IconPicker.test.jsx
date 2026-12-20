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
    await user.click(screen.getByRole('button', { name: 'Salvar ícone' }));
    expect((await screen.findByRole('alert')).textContent).toContain('erro de rede');
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Salvar ícone' }));
    expect(onSave).toHaveBeenLastCalledWith('heart');
    expect(onClose).toHaveBeenCalledOnce();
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
