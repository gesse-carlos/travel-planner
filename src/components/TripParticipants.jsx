import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { ChosenIcon, profileIcons } from './IconPicker.jsx';

export default function TripParticipants({ query, tripId, localTravelers }) {
  const { members: participants, status, error, refresh } = query;
  const loading = status === 'loading';
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverId = React.useId();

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
      if (!open && tripId && !loading) refresh();
    }}><Icon name="users" size={14} /> {label}</button>
    {open && <section id={popoverId} className="trip-history-popover trip-participants-popover" aria-label="Viajantes da viagem">
      <strong>Viajantes da viagem</strong>
      {loading && tripId && <p role="status">Carregando viajantes...</p>}
      {error && tripId && <p role="alert">{error} <button type="button" onClick={refresh}>Tentar novamente</button></p>}
      {!loading && !error && !list.length && <p>Nenhum viajante encontrado.</p>}
      {!loading && !error && <ul>{list.map((participant) => <li key={participant.user_id}>
        <ChosenIcon value={{ icon: participant.icon, photoUrl: participant.photoUrl }} options={profileIcons} fallback={(participant.display_name || 'V').slice(0, 1).toUpperCase()} className="profile-avatar" />
        <span>{participant.display_name || 'Usuário sem nome'}</span>
      </li>)}</ul>}
    </section>}
  </div>;
}
