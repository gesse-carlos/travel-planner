import { describe, expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { PROFILE_PHOTO_MAX_SIZE, uploadProfilePhoto } from './profilePhoto.js';

describe('AC-FOTO-01: validação de foto de perfil', () => {
  it('recusa tipos não permitidos e arquivos vazios ou grandes antes de enviar', async () => {
    const client = { storage: { from: vi.fn() } };
    for (const file of [
      new File(['x'], 'file.svg', { type: 'image/svg+xml' }),
      new File([], 'empty.png', { type: 'image/png' }),
      new File([new Uint8Array(PROFILE_PHOTO_MAX_SIZE + 1)], 'big.png', { type: 'image/png' }),
    ]) await expect(uploadProfilePhoto(client, 'me', file)).rejects.toThrow();
    expect(client.storage.from).not.toHaveBeenCalled();
  });

  it('AC-FOTO-01: reconhece código do bucket ausente e preserva outros erros', async () => {
    const upload = vi.fn();
    const client = { storage: { from: vi.fn(() => ({ upload })) } };
    const file = new File(['x'], 'foto.webp', { type: 'image/webp' });
    const missing = { code: 'NoSuchBucket', message: 'Bucket not found' };
    upload.mockResolvedValueOnce({ error: missing });
    await expect(uploadProfilePhoto(client, 'me', file)).rejects.toMatchObject({
      message: expect.stringContaining('administrador'),
      cause: missing,
    });
    const forbidden = { status: 403, message: 'Acesso negado' };
    upload.mockResolvedValueOnce({ error: forbidden });
    await expect(uploadProfilePhoto(client, 'me', file)).rejects.toBe(forbidden);
    const unrelated = { status: 400, message: 'Payload too large' };
    upload.mockResolvedValueOnce({ error: unrelated });
    await expect(uploadProfilePhoto(client, 'me', file)).rejects.toBe(unrelated);
  });

  it('AC-FOTO-01: interpreta resposta Storage 400 sem código específico', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    ));
    const client = createClient('http://127.0.0.1:54321', 'local-test-key', {
      global: { fetch },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await expect(uploadProfilePhoto(client, 'me', new File(['x'], 'foto.webp', { type: 'image/webp' })))
      .rejects.toThrow('aplicar as migrations pendentes');
    expect(fetch).toHaveBeenCalledOnce();
  });
});
