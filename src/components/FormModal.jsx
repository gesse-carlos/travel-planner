import React, { useState } from 'react';
import Icon from './Icon.jsx';
import Field from './Field.jsx';
import IconPicker, { tripIcons } from './IconPicker.jsx';

function FormModal({ modal, onClose, onSave, hidden = false }) {
  const [values, setValues] = useState(modal.item || modal.initialValues || {});
  const setValue = (name, value) => setValues((current) => ({ ...current, [name]: value, ...(name === 'country' ? { city: '' } : {}) }));
  return <div className="modal-backdrop" role="presentation" aria-hidden={hidden || undefined} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header className="modal-head"><div><p className="eyebrow">{modal.eyebrow || 'PLANEJAMENTO DA VIAGEM'}</p><h2 id="modal-title">{modal.title}</h2></div><button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></header>
      {(modal.kind === 'stop' || modal.kind === 'newStop') && <p className="stop-date-help">Destinos incluem as datas inicial e final. O check-out é opcional, não conta como dia alocado e, se vazio, considera o dia seguinte ao fim. Em voos, informe partida e chegada: 26→27 pode durar 1 dia. Bate-volta ocupa 1 dia, com ida e retorno na mesma data, sem pernoite. Ao mudar dias, a data final e as etapas consecutivas seguintes são ajustadas.</p>}
      <form onSubmit={(event) => { event.preventDefault(); onSave(values); }}>
        <div className="form-grid">{modal.fields
          .filter((field) => !field.visible || field.visible(values))
          .filter((field) => !['stop', 'newStop'].includes(modal.kind) || field.name !== 'checkOut' || values.type === 'destination' || !values.type)
          .map((field) => {
            const resolvedField = typeof field.options === 'function'
              ? { ...field, options: field.options(values) }
              : field;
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
