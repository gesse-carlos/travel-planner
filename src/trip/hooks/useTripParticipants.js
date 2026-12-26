import { useCallback, useEffect, useState } from 'react';
import { fetchTripParticipants } from '../../features/collaboration/services/participants.js';
import { profileAvatarUrl } from '../../features/account/services/profiles.js';
import { describeSchemaError } from '../../lib/schemaError.js';

const pending = { status: 'loading', members: [], error: '' };
const local = { status: 'ready', members: [], error: '' };

// Uma única consulta por viagem alimenta a contagem, o popover e o orçamento.
// Atualizar também ao abrir a lista pois um convite aceito não altera trips.version.
export function useTripParticipants(client, tripId, version) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const refresh = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    if (!tripId) return undefined;
    let active = true;
    const load = async () => {
      try {
        const members = await fetchTripParticipants(tripId, client || undefined);
        if (!active) return;
        setResult({
          tripId, version, attempt, status: 'ready',
          members: members.map((member) => ({
            ...member,
            photoUrl: profileAvatarUrl(member.photo_path, client || undefined),
          })),
          error: '',
        });
      } catch (error) {
        if (active) setResult({
          tripId, version, attempt, status: 'error', members: [],
          error: `Não foi possível carregar os viajantes: ${describeSchemaError(error)}`,
        });
      }
    };
    load();
    return () => { active = false; };
  }, [client, tripId, version, attempt]);

  const current = result?.tripId === tripId && result?.version === version && result?.attempt === attempt;
  return { ...(!tripId ? local : current ? result : pending), refresh };
}
