import { supabase } from '../../../lib/supabase.js';

export async function createTripInvite(tripId, email) {
  const { data, error } = await supabase.rpc('create_trip_invite', { p_trip_id: tripId, p_email: email.trim() });
  if (error) throw error;
  if (!data?.token || !Number.isFinite(Date.parse(data.expires_at))) {
    throw new Error('Não foi possível confirmar o link ou a validade do convite.');
  }
  return data;
}

export async function acceptTripInvite(token) {
  const { data, error } = await supabase.rpc('accept_trip_invite', { p_token: token.trim() });
  if (error) throw error;
  if (!data?.id) throw new Error('O convite foi aceito, mas não foi possível identificar a viagem.');
  return data;
}
