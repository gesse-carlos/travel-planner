import { describe, expect, it, vi } from 'vitest';
import { createSignOutAction } from './accountActions.js';

describe('ações da conta', () => {
  it('AC-AUTH-02: bloqueia saída com pendência e confirma novamente antes de sair', async () => {
    const setCloudError = vi.fn();
    const setSigningOut = vi.fn();
    const confirm = vi.fn().mockResolvedValue(true);
    const signOut = vi.fn().mockResolvedValue(undefined);
    const hasPendingChanges = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    await createSignOutAction({
      hasPendingChanges,
      confirm,
      session: { signOut },
      isCurrentSession: () => true,
      setSigningOut,
      setCloudError,
    })();
    expect(confirm).toHaveBeenCalledOnce();
    expect(signOut).not.toHaveBeenCalled();
    expect(setCloudError).toHaveBeenCalledWith(expect.stringContaining('pendentes'));
    expect(setSigningOut).not.toHaveBeenCalled();
  });

  it('AC-AUTH-02: preserva a sessão e informa falha ao sair', async () => {
    const setCloudError = vi.fn();
    const setSigningOut = vi.fn();
    const signOut = vi.fn().mockRejectedValue(new Error('Sem conexão'));
    await createSignOutAction({
      hasPendingChanges: () => false,
      confirm: vi.fn().mockResolvedValue(true),
      session: { signOut },
      isCurrentSession: () => true,
      setSigningOut,
      setCloudError,
    })();
    expect(setSigningOut).toHaveBeenNthCalledWith(1, true);
    expect(setSigningOut).toHaveBeenLastCalledWith(false);
    expect(setCloudError).toHaveBeenCalledWith('Sem conexão');
  });
});
