import React, { useState } from 'react';
import Icon from './Icon.jsx';
import Field from './Field.jsx';
import IconPicker, { tripIcons } from './IconPicker.jsx';
import { getCountryCode } from '../data/countries.js';

function FormModal({ modal, onClose, onSave, hidden = false, locations, locationStatus, onRetryLocations }) {
  const [values, setValues] = useState(modal.item || modal.initialValues || {});
  const setValue = (name, value) => setValues((current) => ({ ...current, [name]: value, ...(name === 'country' ? { city: '' } : {}) }));
  const hasLocations = locations && ['activity', 'stay', 'stop', 'newStop'].includes(modal.kind);
  return <div className="modal-backdrop" role="presentation" aria-hidden={hidden || undefined} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header className="modal-head"><div><p className="eyebrow">{modal.eyebrow || 'PLANEJAMENTO DA VIAGEM'}</p><h2 id="modal-title">{modal.title}</h2></div><button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></header>
      {(modal.kind === 'stop' || modal.kind === 'newStop') && <p className="stop-date-help">Destinos incluem as datas inicial e final. O check-out é opcional, não conta como dia alocado e, se vazio, considera o dia seguinte ao fim. Em voos, informe partida e chegada: 26→27 pode durar 1 dia. Bate-volta ocupa 1 dia, com ida e retorno na mesma data, sem pernoite. Ao mudar dias, a data final e as etapas consecutivas seguintes são ajustadas.</p>}
      {hasLocations && <div className="stop-date-help">
        {locationStatus === 'loading' && <p role="status">Carregando catálogo de cidades...</p>}
        {locationStatus === 'error' && <div role="alert">Não foi possível carregar o catálogo completo de cidades. A lista local é limitada. <button type="button" className="inline-action" onClick={onRetryLocations}>Tentar novamente</button></div>}
        <p>Cidades: <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>, via <a href="https://github.com/lutangar/cities.json" target="_blank" rel="noreferrer">cities.json 1.1.67</a>, adaptado para países europeus. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. A cobertura não inclui necessariamente todas as localidades.</p>
      </div>}
      <form onSubmit={(event) => { event.preventDefault(); onSave(values); }}>
        <div className="form-grid">{modal.fields
          .filter((field) => !field.visible || field.visible(values))
          .filter((field) => !['stop', 'newStop'].includes(modal.kind) || field.name !== 'checkOut' || values.type === 'destination' || !values.type)
          .map((field) => {
            let resolvedField = typeof field.options === 'function'
              ? { ...field, options: field.options(values) }
              : field;
            if (hasLocations && field.name === 'country') {
              const options = locations.countries.map((country) => ({ value: country.code, label: country.name }));
              if (['stop', 'newStop'].includes(modal.kind)) options.push({ value: 'flight', label: 'Transporte / voo' });
              resolvedField = { ...resolvedField, options };
            } else if (hasLocations && field.name === 'city') {
              const code = getCountryCode(values.country);
              resolvedField = { ...resolvedField, options: (locations.cities[code] || []).map((city) => ({ value: city, label: city })) };
            }
            const legacyOption = value => resolvedField.type === 'select' && value && !resolvedField.options?.some(option => (option.value || option) === value)
              ? [{ value, label: value }, ...resolvedField.options]
              : resolvedField.options;
            return <Field key={field.name} field={{ ...resolvedField, options: legacyOption(values[field.name]) }} value={values[field.name]} onChange={setValue} />;
          })}</div>
        {modal.kind === 'trip' && <IconPicker label="Ícone da viagem" value={values.icon} onChange={(value) => setValue('icon', value)} options={tripIcons} />}
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancelar</button><button type="submit" className="button primary">{modal.item ? 'Salvar alterações' : 'Adicionar'}</button></div>
      </form>
    </section>
  </div>;
}

export default FormModal;
