import React from 'react';
import Select from '../shared/ui/Select.jsx';
import LocationSearch from './LocationSearch.jsx';

function Field({ field, value, onChange, error }) {
  if (field.type === 'location-search') {
    return <LocationSearch field={field} value={value} onChange={onChange} error={error} cities={field.cities} usedCities={field.usedCities} />;
  }
  const errorId = error ? `${field.name}-error` : undefined;
  const common = {
    id: field.name,
    value: value ?? '',
    onChange: (event) => onChange(field.name, event.target.type === 'checkbox' ? event.target.checked : event.target.value),
    required: field.required,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': errorId,
  };
  if (field.hidden) return null;
  return <div className={`field ${field.wide ? 'field-wide' : ''}`}>
    <label htmlFor={field.name}>
      <span>{field.label}{field.required && <b aria-hidden="true"> *</b>}</span>
      {field.type === 'checkbox'
        ? <input {...common} type="checkbox" checked={Boolean(value)} />
        : field.type === 'select'
        ? <Select {...common} options={field.options} />
        : field.type === 'textarea'
          ? <textarea {...common} rows={3} placeholder={field.placeholder || ''} />
          : <><input {...common} type={field.type || 'text'} list={field.suggestions?.length ? `${field.name}-suggestions` : undefined} placeholder={field.placeholder || ''} min={field.min} max={field.max} step={field.step} />
            {field.suggestions?.length > 0 && <datalist id={`${field.name}-suggestions`}>{field.suggestions.map((suggestion) => <option key={suggestion} value={suggestion} />)}</datalist>}
          </>}
    </label>
    {error && <small id={errorId} className="field-error" role="alert">{error}</small>}
  </div>;
}

export default Field;
