export const PROFILE_PHOTO_BUCKET = 'profile-photos';
export const PROFILE_PHOTO_MAX_SIZE = 2 * 1024 * 1024;
const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function uploadProfilePhoto(supabase, userId, file) {
  const extension = extensions[file.type];
  if (!extension) throw new Error('Escolha uma imagem JPEG, PNG ou WebP.');
  if (!file.size || file.size > PROFILE_PHOTO_MAX_SIZE) throw new Error('A imagem deve ter até 2 MiB e não estar vazia.');
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(PROFILE_PHOTO_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

export function profilePhotoUrl(supabase, path) {
  return path ? supabase.storage.from(PROFILE_PHOTO_BUCKET).getPublicUrl(path).data.publicUrl : null;
}
