import { beforeEach, expect, it, vi } from 'vitest';
import { readSession, signIn, signOut, signUp, subscribeToAuth } from './auth.js';
import { fetchProfiles, saveProfile } from './profiles.js';

const client = vi.hoisted(() => ({
  auth: { getSession: vi.fn(), onAuthStateChange: vi.fn(), signInWithPassword: vi.fn(), signUp: vi.fn(), signOut: vi.fn() },
  from: vi.fn(),
  storage: { from: vi.fn() },
}));
vi.mock('../../../lib/supabase.js', () => ({ supabase: client }));
beforeEach(() => vi.resetAllMocks());

it('AC-SERVICOS-01: preserva senha e retorno do convite, com ou sem sessão no cadastro', async () => {
  const redirect = 'https://example.test/?invite=teste';
  const credentials = { email: 'ana@example.test', password: ' exemplo ' };
  const session = { user: { id: 'a' } };
  client.auth.signUp.mockResolvedValueOnce({ data: { session: null } }).mockResolvedValueOnce({ data: { session } });
  client.auth.signInWithPassword.mockResolvedValue({ error: null });
  await expect(signUp(' ana@example.test ', credentials.password, redirect)).resolves.toBeNull();
  expect(client.auth.signUp).toHaveBeenCalledWith({ ...credentials, options: { emailRedirectTo: redirect } });
  await expect(signUp(credentials.email, credentials.password, redirect)).resolves.toBe(session);
  await signIn(' ana@example.test ', credentials.password);
  expect(client.auth.signInWithPassword).toHaveBeenCalledWith(credentials);
});

it('AC-SERVICOS-01: lê a conta, encerra a assinatura e propaga falha ao sair', async () => {
  const session = { user: { id: 'a' } };
  const unsubscribe = vi.fn();
  const onChange = vi.fn();
  client.auth.getSession.mockResolvedValue({ data: { session } });
  client.auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe } } });
  client.auth.signOut.mockResolvedValue({ error: new Error('Sem conexão') });
  await expect(readSession()).resolves.toBe(session);
  const stop = subscribeToAuth(onChange);
  expect(client.auth.onAuthStateChange).toHaveBeenCalledWith(onChange);
  stop();
  expect(unsubscribe).toHaveBeenCalledOnce();
  await expect(signOut()).rejects.toThrow('Sem conexão');
});

it('AC-SERVICOS-01: converte perfis e preserva código e detalhe de erro do schema', async () => {
  const row = { user_id: 'a', icon: null, photo_path: 'a/foto.png', display_name: 'Ana' };
  const schemaError = { code: 'PGRST205', message: 'schema cache' };
  const select = vi.fn().mockResolvedValueOnce({ data: [row] }).mockResolvedValueOnce({ error: schemaError });
  client.from.mockReturnValue({ select });
  client.storage.from.mockReturnValue({ getPublicUrl: () => ({ data: { publicUrl: 'https://example.test/a/foto.png' } }) });
  await expect(fetchProfiles()).resolves.toEqual({
    a: { icon: null, photoPath: row.photo_path, photoUrl: 'https://example.test/a/foto.png', displayName: 'Ana' },
  });
  expect(client.from).toHaveBeenCalledWith('user_profiles');
  await expect(fetchProfiles()).rejects.toBe(schemaError);
});

it('AC-SERVICOS-01: interrompe a gravação do perfil quando a sessão muda durante o envio da foto', async () => {
  const photo = new File(['foto'], 'foto.jpg', { type: 'image/jpeg' });
  let active = true;
  client.storage.from.mockReturnValue({ upload: async () => { active = false; return { error: null }; } });
  await saveProfile('a', { photo }, () => active);
  expect(client.from).not.toHaveBeenCalled();
});
