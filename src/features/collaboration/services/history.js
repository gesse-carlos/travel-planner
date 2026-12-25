import { supabase } from '../../../lib/supabase.js';

const PAGE_SIZE = 20;

export async function fetchTripHistory(tripId, offset = 0, client = supabase) {
  const { data, error } = await client.from('trip_change_history')
    .select('version, author_name, changed_at, changes')
    .eq('trip_id', tripId)
    .order('version', { ascending: false })
    .range(offset, offset + PAGE_SIZE);
  if (error) throw error;
  if (!Array.isArray(data) || data.some((row) => !Array.isArray(row?.changes))) {
    throw new Error('Resposta de histórico inválida.');
  }
  // O limite superior de range é inclusivo. O registro extra indica a próxima página.
  return { entries: data.slice(0, PAGE_SIZE), hasMore: data.length > PAGE_SIZE };
}
