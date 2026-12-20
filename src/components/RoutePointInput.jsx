import React, { useEffect, useId, useState } from 'react';
import { isCoordinate, requestRouteService } from '../lib/routeService.js';

const emptyCountries = [];

export default function RoutePointInput({ label, point, onChange, token, enabled, city = '', country = '', countries = emptyCountries, suggestions = [] }) {
  const id = useId();
  const listId = `${id}-list`;
  const [focused, setFocused] = useState(false);
  const [results, setResults] = useState([]);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const query = point.label.trim();

  useEffect(() => {
    setResults([]);
    setActive(-1);
    setError('');
    setStatus('');
    if (!enabled || !focused || point.coordinates || query.length < 3) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus('Buscando lugares...');
      try {
        const data = await requestRouteService(token, { operation: 'autocomplete', query, city, country, countries }, controller.signal);
        if (controller.signal.aborted) return;
        const choices = (Array.isArray(data.features) ? data.features : [])
          .filter((item) => typeof item.properties?.label === 'string' && isCoordinate(item.geometry?.coordinates))
          .map((item) => ({ label: item.properties.label, coordinates: item.geometry.coordinates }));
        setResults(choices);
        const summary = choices.length ? `${choices.length} sugestões encontradas.` : 'Nenhum lugar encontrado. Revise a busca.';
        setStatus(data.unidentifiedCountries ? `${summary} Resultados sem país identificável foram omitidos.` : summary);
      } catch (failure) {
        if (!controller.signal.aborted) { setError(failure.message); setStatus(''); }
      }
    }, 600);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [city, country, countries, enabled, focused, point.coordinates, query, token]);

  const local = focused && query.length >= 2 && !point.coordinates
    ? suggestions.filter((item) => item.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))).slice(0, 5)
      .filter((item) => !results.some((result) => result.label === item))
      .map((item) => ({ label: item, coordinates: null }))
    : [];
  const choices = [...local, ...results];
  const choose = (choice) => {
    onChange(choice);
    setResults([]);
    setFocused(!choice.coordinates);
    setStatus('');
  };

  return <div className="field route-point-input">
    <label htmlFor={id}>{label} <b aria-hidden="true">*</b></label>
    <input id={id} role="combobox" aria-expanded={focused && choices.length > 0} aria-controls={listId}
      aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-option-${active}` : undefined}
      value={point.label} required autoComplete="off" onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)} onChange={(event) => { setFocused(true); onChange({ label: event.target.value, coordinates: null }); }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowDown' && choices.length) { event.preventDefault(); setActive((current) => Math.min(current + 1, choices.length - 1)); }
        if (event.key === 'ArrowUp' && choices.length) { event.preventDefault(); setActive((current) => Math.max(current - 1, 0)); }
        if (event.key === 'Enter' && active >= 0 && choices[active]) { event.preventDefault(); choose(choices[active]); }
        if (event.key === 'Escape') { setFocused(false); setResults([]); }
      }} />
    {focused && choices.length > 0 && <ul id={listId} className="route-point-results" role="listbox">
      {choices.map((choice, index) => <li id={`${id}-option-${index}`} role="option" aria-selected={active === index} key={`${choice.label}-${index}`}
        onMouseDown={(event) => event.preventDefault()} onClick={() => choose(choice)}>
        {choice.label}{!choice.coordinates && <small> · local da viagem, sem coordenadas</small>}
      </li>)}
    </ul>}
    {point.coordinates && <small>Local selecionado</small>}
    {focused && query.length >= 2 && !point.coordinates && !enabled && <small>Ative a busca de lugares para selecionar coordenadas.</small>}
    {focused && status && <small role="status">{status}</small>}
    {focused && error && <small role="alert">{error}</small>}
  </div>;
}
