import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTripIconUrl, removeTripIcon, TRIP_ICON_BUCKET, uploadTripIcon } from './tripIcon.js';

const file = (contents, type, name = 'icone.png') => new File([contents], name, { type });

describe('ícones personalizados de viagem', () => {
  afterEach(() => vi.restoreAllMocks());

  it('AC-ICONES-02: valida tipo e tamanho antes de enviar', async () => {
    const client = { storage: { from: vi.fn() } };
    await expect(uploadTripIcon(client, 'trip-id', file('x', 'image/gif'))).rejects.toThrow('JPEG, PNG ou WebP');
    await expect(uploadTripIcon(client, 'trip-id', file('', 'image/png'))).rejects.toThrow('não estar vazia');
    await expect(uploadTripIcon(client, 'trip-id', file(new Uint8Array(2 * 1024 * 1024 + 1), 'image/png'))).rejects.toThrow('2 MiB');
    expect(client.storage.from).not.toHaveBeenCalled();
  });

  it('AC-ICONES-02: envia com nome único e MIME validado e gera URL assinada', async () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('123e4567-e89b-42d3-a456-426614174000');
    const storage = {
      upload: vi.fn().mockResolvedValue({ error: null }),
      createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: 'https://example.test/signed' }, error: null }),
    };
    const client = { storage: { from: vi.fn().mockReturnValue(storage) } };
    const image = file('image', 'image/webp', 'icone.webp');

    await expect(uploadTripIcon(client, 'trip-id', image)).resolves.toBe('trip-id/123e4567-e89b-42d3-a456-426614174000.webp');
    expect(client.storage.from).toHaveBeenCalledWith(TRIP_ICON_BUCKET);
    expect(storage.upload).toHaveBeenCalledWith(
      'trip-id/123e4567-e89b-42d3-a456-426614174000.webp',
      image,
      { contentType: 'image/webp', upsert: false },
    );
    await expect(createTripIconUrl(client, 'trip-id/icon.png')).resolves.toBe('https://example.test/signed');
    expect(storage.createSignedUrl).toHaveBeenCalledWith('trip-id/icon.png', 3600);
  });

  it('AC-ICONES-02: propaga falhas de envio, leitura e remoção', async () => {
    const storage = {
      upload: vi.fn().mockResolvedValue({ error: new Error('falha no envio') }),
      createSignedUrl: vi.fn().mockResolvedValue({ data: null, error: new Error('falha na leitura') }),
      remove: vi.fn().mockResolvedValue({ error: new Error('falha na remoção') }),
    };
    const client = { storage: { from: vi.fn().mockReturnValue(storage) } };
    await expect(uploadTripIcon(client, 'trip-id', file('x', 'image/png'))).rejects.toThrow('falha no envio');
    await expect(createTripIconUrl(client, 'trip-id/icon.png')).rejects.toThrow('falha na leitura');
    await expect(removeTripIcon(client, 'trip-id/icon.png')).rejects.toThrow('falha na remoção');
    expect(storage.remove).toHaveBeenCalledWith(['trip-id/icon.png']);
  });
});
