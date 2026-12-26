import { supabase } from '../../../lib/supabase.js';
import { PROFILE_PHOTO_BUCKET, profilePhotoUrl, uploadProfilePhoto } from '../../../lib/profilePhoto.js';
import { describeSchemaError } from '../../../lib/schemaError.js';

export function profileAvatarUrl(path, client = supabase) {
  return profilePhotoUrl(client, path);
}

function toProfile(row) {
  return {
    icon: row.icon,
    photoPath: row.photo_path,
    photoUrl: profileAvatarUrl(row.photo_path),
    displayName: row.display_name,
  };
}

export async function fetchProfiles() {
  const { data, error } = await supabase.from('user_profiles').select('user_id, icon, photo_path, display_name');
  if (error) throw error;
  if (!Array.isArray(data) || data.some((row) => !row?.user_id)) throw new Error('Resposta de perfis inválida.');
  return Object.fromEntries(data.map((row) => [row.user_id, toProfile(row)]));
}

export async function saveProfile(userId, { icon, photo, existingPhotoPath, displayName }, isCurrentSession) {
  if (!isCurrentSession()) return;
  const photoPath = photo ? await uploadProfilePhoto(supabase, userId, photo) : existingPhotoPath;
  if (!isCurrentSession()) return;
  const row = {
    user_id: userId,
    icon: photoPath ? null : icon || null,
    photo_path: photoPath || null,
    display_name: displayName || null,
  };
  const { error } = await supabase.from('user_profiles').upsert(row);
  if (!isCurrentSession()) return;
  if (error) {
    if (photo) {
      const { error: cleanupError } = await supabase.storage.from(PROFILE_PHOTO_BUCKET).remove([photoPath]);
      if (cleanupError) throw new Error(`${describeSchemaError(error)} Não foi possível remover a foto enviada: ${cleanupError.message}`);
    }
    throw error;
  }
  return toProfile(row);
}
