import { useCallback, useEffect, useState } from 'react';
import { describeSchemaError } from '../../lib/schemaError.js';
import { profilePhotoUrl } from '../../lib/profilePhoto.js';

const pending = { status: 'loading', members: [], error: '' };
const local = { status: 'ready', members: [], error: '' };

// Uma única consulta por viagem alimenta a contagem, o popover e o orçamento.
// Atualizar também ao abrir a lista pois um convite aceito não altera trips.version.
export function useTripParticipants(client, tripId, version) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const refresh = useCallback(() => setAttempt(value => value + 1), []);

  useEffect(() => {
    if (!tripId) return undefined;
    let active = true;
    const load = async () => {
      try {
        const {data, error} = await client.rpc('get_trip_participants', {p_trip_id: tripId});
        if (error) throw error;
        if (!Array.isArray(data)) throw new Error('A resposta de participantes da viagem é inválida.');
        if (!active) return;
        const members = data.filter(member => String(member?.user_id || '').trim())
          .map(member => ({ ...member, photoUrl: profilePhotoUrl(client, member.photo_path) }));
        setResult({ tripId, version, attempt, status: 'ready', members, error: '' });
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
