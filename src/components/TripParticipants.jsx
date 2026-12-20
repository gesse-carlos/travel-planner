import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { ChosenIcon, profileIcons } from './IconPicker.jsx';
import { profilePhotoUrl } from '../lib/profilePhoto.js';
import { describeSchemaError } from '../lib/schemaError.js';

export default function TripParticipants({ supabase, tripId, version, localTravelers }) {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(Boolean(tripId));
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const requestRef = useRef(0);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverId = React.useId();

  const load = async () => {
    const request = ++requestRef.current;
    setLoading(true);
    setError('');
    setParticipants([]);
    try {
      const { data, error: queryError } = await supabase.rpc('get_trip_participants', { p_trip_id: tripId });
      if (queryError) throw queryError;
      if (!Array.isArray(data)) throw new Error('Resposta inválida do servidor.');
      if (request === requestRef.current) setParticipants(data);
    } catch (loadError) {
      if (request === requestRef.current) setError(`Não foi possível carregar os viajantes: ${describeSchemaError(loadError)}`);
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (tripId) load();
    return () => { requestRef.current += 1; };
  }, [supabase, tripId, version]);

  useEffect(() => {
    if (!open) return undefined;
    const dismiss = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      } else if (event.type === 'pointerdown' && !containerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [open]);

  const list = tripId ? participants : localTravelers.map((name, index) => ({ user_id: index, display_name: name }));
  const label = loading && tripId ? 'Carregando viajantes...' : error && tripId ? 'Viajantes indisponíveis' : `${list.length} ${list.length === 1 ? 'viajante' : 'viajantes'}`;
  return <div className="trip-participants" ref={containerRef}>
    <button ref={triggerRef} type="button" className="traveler-count" aria-expanded={open} aria-controls={popoverId} onClick={() => {
      setOpen(!open);
      if (!open && tripId) load();
    }}><Icon name="users" size={14} /> {label}</button>
    {open && <section id={popoverId} className="trip-history-popover trip-participants-popover" aria-label="Viajantes da viagem">
      <strong>Viajantes da viagem</strong>
      {loading && tripId && <p role="status">Carregando viajantes...</p>}
      {error && tripId && <p role="alert">{error} <button type="button" onClick={load}>Tentar novamente</button></p>}
      {!loading && !error && !list.length && <p>Nenhum viajante encontrado.</p>}
      {!loading && !error && <ul>{list.map((participant) => <li key={participant.user_id}>
        <ChosenIcon value={{ icon: participant.icon, photoUrl: tripId ? profilePhotoUrl(supabase, participant.photo_path) : null }} options={profileIcons} fallback={(participant.display_name || 'V').slice(0, 1).toUpperCase()} className="profile-avatar" />
        <span>{participant.display_name || 'Usuário sem nome'}</span>
      </li>)}</ul>}
    </section>}
  </div>;
}
