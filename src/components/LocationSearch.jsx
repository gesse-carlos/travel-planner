import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

const fold = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR')
  .trim();

const rankLocation = (location, query) => {
  const name = typeof location === 'string' ? fold(location) : location.folded;
  if (!query) return 0;
  if (name === query) return 0;
  if (name.startsWith(query)) return 1;
  if (name.includes(query)) return 2;
  return 3;
};

export const createLocationIndex = ({ cities = [], usedCities = [] } = {}) => {
  const unique = [...new Set([...usedCities, ...cities].filter((city) => typeof city === 'string' && city.trim()))];
  const used = new Set(usedCities.map(fold));
  return unique.map((city) => ({ value: city, folded: fold(city), used: used.has(fold(city)) }));
};

export const getLocationSearchResults = ({ cities = [], usedCities = [], index = null, query = '', limit = 20 } = {}) => {
  const entries = index || createLocationIndex({ cities, usedCities });
  const normalizedQuery = fold(query);
  const pool = normalizedQuery.length >= 2
    ? entries.filter((city) => city.folded.includes(normalizedQuery))
    : entries.filter((city) => city.used);
  return pool
    .sort((first, second) => rankLocation(first, normalizedQuery) - rankLocation(second, normalizedQuery)
      || first.folded.localeCompare(second.folded, 'pt-BR'))
    .slice(0, limit)
    .map((city) => city.value);
};

function LocationSearch({ field, value, onChange, error, cities = [], usedCities = [] }) {
  const listId = useId();
  const inputRef = useRef(null);
  const [query, setQuery] = useState(value || '');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const locationIndex = useMemo(() => createLocationIndex({ cities, usedCities }), [cities, usedCities]);
  const results = useMemo(() => getLocationSearchResults({ index: locationIndex, query }), [locationIndex, query]);
  const errorId = error ? `${field.name}-error` : undefined;

  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query, cities, usedCities]);

  const choose = (city) => {
    setQuery(city);
    setOpen(false);
    setActiveIndex(-1);
    onChange(field.name, city);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (event.key === 'ArrowDown' && open && results.length) {
      event.preventDefault();
      setActiveIndex((current) => Math.min(current + 1, results.length - 1));
    } else if (event.key === 'ArrowUp' && open && results.length) {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter' && open && results.length) {
      event.preventDefault();
      choose(results[activeIndex >= 0 ? activeIndex : 0]);
    }
  };

  const showResults = open && (results.length > 0 || query.trim().length >= 2);
  return <div className={`field ${field.wide ? 'field-wide' : ''} location-search-field`}>
    <label htmlFor={field.name}>
      <span>{field.label}{field.required && <b aria-hidden="true"> *</b>}</span>
      <input
        ref={inputRef}
        id={field.name}
        type="text"
        value={query}
        placeholder={field.placeholder || 'Digite uma cidade'}
        required={field.required}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={showResults}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={errorId}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          onChange(field.name, event.target.value);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => window.setTimeout(() => setOpen(false), 0)}
      />
    </label>
    <div className="sr-only" aria-live="polite">
      {showResults ? `${results.length} ${results.length === 1 ? 'cidade sugerida' : 'cidades sugeridas'}` : ''}
    </div>
    {showResults && <ul id={listId} className="location-search-results" role="listbox" aria-label={`Sugestões para ${field.label}`}>
      {results.length ? results.map((city, index) => <li key={city}>
        <button
          id={`${listId}-${index}`}
          type="button"
          role="option"
          aria-selected={index === activeIndex}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => choose(city)}
        >{city}</button>
      </li>) : <li className="location-search-empty" role="option" aria-disabled="true">Nenhuma cidade encontrada. Você pode informar o nome manualmente.</li>}
    </ul>}
    {error && <small id={errorId} className="field-error" role="alert">{error}</small>}
  </div>;
}

export default LocationSearch;
