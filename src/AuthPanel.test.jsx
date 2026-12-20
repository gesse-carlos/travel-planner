import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthPanel from './AuthPanel.jsx';

describe('autenticação do frontend', () => {
  afterEach(cleanup);

  it('AC-AUTH-01: envia cadastro ao Supabase e explica a confirmação de email pendente', async () => {
    const user = userEvent.setup();
    const signUp = vi.fn().mockResolvedValue({ data: { session: null }, error: null });
    const supabase = { auth: { signUp, signInWithPassword: vi.fn() } };
    render(<AuthPanel supabase={supabase} inviteToken={null} onGuest={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /Criar conta/ }));
    await user.type(screen.getByLabelText('Email'), 'viajante@example.test');
    await user.type(screen.getByLabelText(/Senha/), 'senha-segura-123');
    await user.click(screen.getByRole('button', { name: 'Criar conta', exact: true }));

    await waitFor(() => expect(signUp).toHaveBeenCalledOnce());
    expect(signUp.mock.calls[0][0].email).toBe('viajante@example.test');
    expect(signUp.mock.calls[0][0].password).toBe('senha-segura-123');
    expect(screen.getByRole('status').textContent).toMatch(/confirme seu email/i);
  });

  it('AC-AUTH-01: expõe a opção sem conta e encaminha a escolha para a aplicação', async () => {
    const onGuest = vi.fn();
    render(<AuthPanel supabase={{ auth: {} }} inviteToken={null} onGuest={onGuest} />);

    fireEvent.click(screen.getByRole('button', { name: /Continuar sem conta/ }));
    expect(onGuest).toHaveBeenCalledOnce();
  });

  it('AC-AUTH-01: autentica com email e senha via serviço de autenticação', async () => {
    const user = userEvent.setup();
    const signInWithPassword = vi.fn().mockResolvedValue({ data: { session: {} }, error: null });
    render(<AuthPanel supabase={{ auth: { signInWithPassword } }} inviteToken={null} onGuest={vi.fn()} />);

    await user.type(screen.getByLabelText('Email'), 'viajante@example.test');
    await user.type(screen.getByLabelText(/Senha/), 'senha-segura-123');
    await user.click(screen.getByRole('button', { name: 'Entrar', exact: true }));

    await waitFor(() => expect(signInWithPassword).toHaveBeenCalledOnce());
    expect(signInWithPassword.mock.calls[0][0]).toEqual({
      email: 'viajante@example.test',
      password: 'senha-segura-123',
    });
  });
});
