import { supabase } from '../../lib/supabase.js';
import { fetchSharedTrip, isSharedTrip } from './sharedTrips.js';

export function subscribeToTrip(tripId, { onTrip, onError, onConnected }) {
  let active = true;
  let connection = 0;
  const refresh = async (currentConnection) => {
    try {
      const trip = await fetchSharedTrip(tripId);
      if (!active || currentConnection !== connection) return;
      if (trip) onTrip(trip);
      else onError('A viagem compartilhada não está mais disponível para esta conta.');
    } catch (error) {
      if (active && currentConnection === connection) {
        onError(`Canal conectado, mas não foi possível confirmar a versão atual: ${error.message}`);
      }
    }
  };

  const channel = supabase.channel(`shared-trip-${tripId}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'trips',
      filter: `id=eq.${tripId}`,
    }, (payload) => {
      if (active && payload.new?.id === tripId && isSharedTrip(payload.new)) onTrip(payload.new);
    })
    .subscribe((status) => {
      if (!active) return;
      connection += 1;
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onError('Conexão em tempo real indisponível. As alterações salvas ainda podem ser recarregadas.');
      } else if (status === 'SUBSCRIBED') {
        onConnected();
        refresh(connection);
      }
    });

  return () => {
    if (!active) return;
    active = false;
    supabase.removeChannel(channel);
  };
}
