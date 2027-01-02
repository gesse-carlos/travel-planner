import React, { useEffect, useRef, useState } from 'react';
import { describeSchemaError } from '../lib/schemaError.js';
import { fetchTripHistory } from '../features/collaboration/services/history.js';

export default function TripChangeHistory({ supabase, tripId, version, profileRevision }) {
  const [entries, setEntries] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const requestRef = useRef(0);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const load = async (offset = 0) => {
    const request = ++requestRef.current;
    setLoading(true);
    setError('');
    try {
      const page = await fetchTripHistory(tripId, offset, supabase);
      if (request !== requestRef.current) return;
      setEntries((previous) => offset ? [...previous, ...page.entries] : page.entries);
      setHasMore(page.hasMore);
    } catch (loadError) {
      if (request === requestRef.current) setError(`Não foi possível carregar o histórico: ${describeSchemaError(loadError)}`);
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    load();
    return () => { requestRef.current += 1; };
  }, [tripId, version, profileRevision]);

  useEffect(() => {
    if (!open) return undefined;
    const dismiss = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.type === 'pointerdown' && !containerRef.current?.contains(event.target)) {
        event.preventDefault();
        close();
      }
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const frame = window.requestAnimationFrame(() => popoverRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  return <div className="trip-history" ref={containerRef}>
    <button ref={triggerRef} className="trip-history-trigger" type="button" aria-expanded={open} aria-controls="trip-change-history" onClick={() => (open ? close() : setOpen(true))}>
      {!error && entries.length ? `${entries[0].author_name || 'Usuário sem nome'} · última alteração` : 'Histórico de alterações'}
    </button>
    {open && <section ref={popoverRef} id="trip-change-history" className="trip-history-popover" aria-label="Histórico de alterações" tabIndex="-1">
      <strong>Histórico de alterações</strong>
      {error && <p role="alert">{error} <button type="button" onClick={() => load()}>Tentar novamente</button></p>}
      {!loading && !error && !entries.length && <p>Ainda não há alterações registradas.</p>}
      <ol>
        {entries.map((entry) => <li key={entry.version}>
          <strong>{entry.author_name || 'Usuário sem nome'}</strong>
          <time dateTime={entry.changed_at}>{new Date(entry.changed_at).toLocaleString('pt-BR')}</time>
          <span>{entry.changes.join(', ')}</span>
        </li>)}
      </ol>
      {loading && <p>Carregando histórico...</p>}
      {hasMore && !loading && <button className="small-primary" type="button" onClick={() => load(entries.length)}>Carregar mais</button>}
    </section>}
  </div>;
}
