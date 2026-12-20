export const TRIP_ICON_BUCKET = 'trip-icons';
export const TRIP_ICON_MAX_SIZE = 2 * 1024 * 1024;
const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function uploadTripIcon(supabase, tripId, file) {
  const extension = extensions[file.type];
  if (!extension) throw new Error('Escolha uma imagem JPEG, PNG ou WebP.');
  if (!file.size || file.size > TRIP_ICON_MAX_SIZE) throw new Error('A imagem deve ter até 2 MiB e não estar vazia.');
  const path = `${tripId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(TRIP_ICON_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

export async function createTripIconUrl(supabase, path) {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(TRIP_ICON_BUCKET).createSignedUrl(path, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function removeTripIcon(supabase, path) {
  if (!path) return;
  const { error } = await supabase.storage.from(TRIP_ICON_BUCKET).remove([path]);
  if (error) throw error;
}
