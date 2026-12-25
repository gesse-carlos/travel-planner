import React from 'react';

function Select({ options = [], ...props }) {
  const choices = options.map(option => typeof option === 'object' ? option : { value: option, label: option });
  const hasValue = value => choices.some(option => String(option.value) === String(value));
  return <select {...props}>
    {!hasValue('') && <option value="">Selecione</option>}
    {props.value !== '' && !hasValue(props.value) && <option value={props.value}>{props.value}</option>}
    {choices.map(({ value, label, disabled }) =>
      <option key={value} value={value} disabled={disabled}>{label ?? value}</option>)}
  </select>;
}

function Field({ field, value, onChange }) {
  const common = {
    id: field.name,
    value: value ?? '',
    onChange: (event) => onChange(field.name, event.target.type === 'checkbox' ? event.target.checked : event.target.value),
    required: field.required,
  };
  if (field.hidden) return null;
  return <label className={`field ${field.wide ? 'field-wide' : ''}`} htmlFor={field.name}>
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
  </label>;
}

export default Field;
