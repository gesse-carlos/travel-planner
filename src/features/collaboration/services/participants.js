import { supabase } from '../../../lib/supabase.js';

export async function fetchTripParticipants(tripId, client = supabase) {
  const { data, error } = await client.rpc('get_trip_participants', { p_trip_id: tripId });
  if (error) throw error;
  if (!Array.isArray(data) || data.some((member) => !String(member?.user_id || '').trim())) {
    throw new Error('A resposta de participantes da viagem é inválida.');
  }
  return data;
}
