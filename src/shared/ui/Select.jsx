import React from 'react';

export default function Select({ options = [], ...props }) {
  const choices = options.map(option => typeof option === 'object' ? option : { value: option, label: option });
  const hasValue = value => choices.some(option => String(option.value) === String(value));
  return <select {...props}>
    {!hasValue('') && <option value="">Selecione</option>}
    {props.value !== '' && !hasValue(props.value) && <option value={props.value}>{props.value}</option>}
    {choices.map(({ value, label, disabled }) =>
      <option key={value} value={value} disabled={disabled}>{label ?? value}</option>)}
  </select>;
}
