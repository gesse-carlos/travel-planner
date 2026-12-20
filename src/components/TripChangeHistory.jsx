import React, { useEffect, useRef, useState } from 'react';
import { describeSchemaError } from '../lib/schemaError.js';

const PAGE_SIZE = 20;

export default function TripChangeHistory({ supabase, tripId, version, profileRevision }) {
  const [entries, setEntries] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const requestRef = useRef(0);
  const containerRef = useRef(null);

  const load = async (offset = 0) => {
    const request = ++requestRef.current;
    setLoading(true);
    setError('');
    try {
      const { data, error: queryError } = await supabase.from('trip_change_history')
        .select('version, author_name, changed_at, changes')
        .eq('trip_id', tripId)
        .order('version', { ascending: false })
        .range(offset, offset + PAGE_SIZE);
      if (queryError) throw queryError;
      if (request !== requestRef.current) return;
      const page = data || [];
      setEntries((previous) => offset ? [...previous, ...page.slice(0, PAGE_SIZE)] : page.slice(0, PAGE_SIZE));
      setHasMore(page.length > PAGE_SIZE);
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
      if (event.key === 'Escape' || (event.type === 'pointerdown' && !containerRef.current?.contains(event.target))) setOpen(false);
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [open]);

  return <div className="trip-history" ref={containerRef}>
    <button className="trip-history-trigger" type="button" aria-expanded={open} aria-controls="trip-change-history" onClick={() => setOpen(!open)}>
      {!error && entries.length ? `${entries[0].author_name || 'Usuário sem nome'} · última alteração` : 'Histórico de alterações'}
    </button>
    {open && <section id="trip-change-history" className="trip-history-popover" aria-label="Histórico de alterações">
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
