import { describe, expect, it, vi } from 'vitest';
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
});
