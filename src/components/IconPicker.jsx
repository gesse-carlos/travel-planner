import React from 'react';
import Icon from './Icon.jsx';

export const profileIcons = [
  ['users', 'Viajante'], ['heart', 'Coração'], ['pin', 'Marcador'], ['calendar', 'Calendário'],
];
export const tripIcons = [
  ['plane', 'Avião'], ['pin', 'Destino'], ['train', 'Trem'], ['heart', 'Coração'], ['ticket', 'Ingresso'],
];

export function ChosenIcon({ value, options, fallback, className }) {
  const selected = options.find(([name]) => name === (typeof value === 'object' && value ? value.icon : value));
  const photoUrl = typeof value === 'object' && value ? value.photoUrl : null;
  return <span className={className} aria-hidden="true">{photoUrl ? <img src={photoUrl} alt="" /> : selected ? <Icon name={selected[0]} size={18} /> : fallback}</span>;
}

export default function IconPicker({ label, value, onChange, options, showPreview = true }) {
  const icon = typeof value === 'object' && value ? value.icon : value;
  const selected = icon === null ? null : options.some(([name]) => name === icon) ? icon : '';
  const photoUrl = typeof value === 'object' && value ? value.photoUrl : null;
  return <fieldset className="icon-picker">
    <legend>{label}</legend>
    <div className="icon-picker-options">
      {[['', 'Padrão'], ...options].map(([name, text]) => <label key={name || 'default'} className="icon-choice">
        <input type="radio" name={label} value={name} checked={selected === name} onChange={() => onChange(name)} />
        <span>{name ? <Icon name={name} size={20} /> : 'Aa'} <small>{text}</small></span>
      </label>)}
    </div>
    {showPreview && <div className="icon-preview">Prévia: <ChosenIcon value={photoUrl ? { icon: selected, photoUrl } : selected} options={options} fallback="A" className="profile-avatar" /></div>}
  </fieldset>;
}
