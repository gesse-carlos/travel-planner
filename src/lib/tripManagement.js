export const selectActiveTrip = (trips, activeTripId) => (
  trips.find((trip) => trip.id === activeTripId) || trips[0] || null
);

export const getTripSwitchBlockReason = ({ dirty, writePending, conflict }) => {
  if (conflict) return 'Resolva o conflito de sincronização antes de trocar de viagem.';
  if (writePending) return 'Aguarde a gravação em andamento antes de trocar de viagem.';
  if (dirty) return 'Aguarde a sincronização das alterações antes de trocar de viagem.';
  return '';
};
