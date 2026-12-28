import { supabase } from '../../lib/supabase.js';
import { createTripIconUrl, removeTripIcon, uploadTripIcon } from '../../lib/tripIcon.js';

export function getTripIconSignature(trips = []) {
  return JSON.stringify((Array.isArray(trips) ? trips : [])
    .map(({ id, icon_path }) => [id, icon_path || null])
    .sort(([firstId], [secondId]) => String(firstId).localeCompare(String(secondId))));
}

export async function fetchTripIconUrls(trips) {
  const results = await Promise.all(trips
    .filter((trip) => trip.icon_path)
    .map(async (trip) => {
      try { return { id: trip.id, url: await createTripIconUrl(supabase, trip.icon_path) }; }
      catch (error) { return { id: trip.id, error }; }
    }));
  return {
    urls: Object.fromEntries(results.filter((result) => result.url).map(({ id, url }) => [id, url])),
    error: results.find((result) => result.error)?.error,
  };
}

export const uploadIcon = (tripId, file) => uploadTripIcon(supabase, tripId, file);
export const removeIcon = (path) => removeTripIcon(supabase, path);
