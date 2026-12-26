import { supabase } from '../../lib/supabase.js';

const TRIP_COLUMNS = 'id, name, state, version, updated_at, owner_id, icon_path';

function validVersion(version) {
  return (typeof version === 'number' || typeof version === 'string') &&
    Number.isSafeInteger(Number(version)) && Number(version) > 0;
}

export function isSharedTrip(trip) {
  return Boolean(trip?.id && validVersion(trip.version) && trip.state &&
    typeof trip.state === 'object' && !Array.isArray(trip.state));
}

export async function listSharedTrips() {
  const { data, error } = await supabase.from('trips')
    .select(TRIP_COLUMNS)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isSharedTrip)) throw new Error('Lista de viagens inválida.');
  return data;
}

export async function fetchSharedTrip(tripId) {
  const { data, error } = await supabase.from('trips')
    .select(TRIP_COLUMNS)
    .eq('id', tripId)
    .maybeSingle();
  if (error) throw error;
  if (data === null) return null;
  if (!isSharedTrip(data) || data.id !== tripId) throw new Error('Resposta de viagem inválida.');
  return data;
}

export async function createSharedTrip(name, state) {
  const { data, error } = await supabase.rpc('create_shared_trip', { p_name: name.trim(), p_state: state });
  if (error) throw error;
  if (!isSharedTrip(data)) throw new Error('Não foi possível confirmar a criação da viagem.');
  return data;
}

export async function deleteSharedTrip(tripId) {
  const { data, error } = await supabase.rpc('delete_shared_trip', { p_trip_id: tripId });
  if (error) throw error;
  if (data?.id !== tripId || data.deleted !== true) throw new Error('Não foi possível confirmar a exclusão da viagem.');
}

export async function saveSharedTrip(tripId, expectedVersion, state) {
  const { data, error } = await supabase.rpc('save_shared_trip', {
    p_trip_id: tripId,
    p_expected_version: expectedVersion,
    p_state: state,
  });
  if (error) throw error;
  if (typeof data?.conflict !== 'boolean' || !validVersion(data.version) ||
      (data.id != null && data.id !== tripId) ||
      (data.conflict ? !isSharedTrip(data) : Number(data.version) !== expectedVersion + 1)) {
    throw new Error('Não foi possível confirmar a gravação da viagem.');
  }
  return data;
}

export async function setSharedTripIcon(tripId, expectedVersion, iconPath) {
  const { data, error } = await supabase.rpc('set_shared_trip_icon', {
    p_trip_id: tripId,
    p_expected_version: expectedVersion,
    p_icon_path: iconPath,
  });
  if (error) throw error;
  if (data?.conflict) throw new Error('A viagem mudou. Recarregue a versão compartilhada antes de alterar o ícone.');
  if (data?.id !== tripId || data.conflict !== false || data.icon_path !== iconPath ||
      !validVersion(data.version) || Number(data.version) !== expectedVersion + 1) {
    throw new Error('Não foi possível confirmar o ícone da viagem.');
  }
  return data;
}
