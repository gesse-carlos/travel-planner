import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Field from './Field.jsx';
import IconPicker, { tripIcons } from './IconPicker.jsx';
import { TRIP_ICON_MAX_SIZE } from '../lib/tripIcon.js';
import { getRoutePoints } from '../lib/routeService.js';
import RoutePointInput from './RoutePointInput.jsx';

function FormModal({ modal, onClose, onSave, hidden = false, canUploadTripIcon = false, tripIconPath = null, tripIconUrl = null, routeToken, locations }) {
  const [values, setValues] = useState(modal.item || modal.initialValues || {});
  const [tripIconFile, setTripIconFile] = useState(null);
  const [removeTripIcon, setRemoveTripIcon] = useState(false);
  const [tripIconPreviewUrl, setTripIconPreviewUrl] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [placeSearchEnabled, setPlaceSearchEnabled] = useState(false);
  const [customLocation, setCustomLocation] = useState({ country: false, city: false });
  const tripIconFileRef = useRef(null);
  const updatePoints = (transform) => setValues((current) => {
    const points = transform(getRoutePoints(current));
    return {
      ...current,
      from: points[0].label,
      to: points[points.length - 1].label,
      waypoints: points.slice(1, -1).map((point) => point.label),
      routePoints: points,
      walkingRoute: null,
    };
  });
  const setPoint = (index, point) => updatePoints((points) => points.map((current, position) => position === index ? point : current));
  const setValue = (name, value) => setValues((current) => {
    const next = {
      ...current,
      [name]: value,
      ...(name === 'country' ? { city: '' } : {}),
    };
    if (modal.kind === 'activity' && ['city', 'date'].includes(name)) {
      const currentSuggestedOrigin = modal.suggestOrigin?.(current) || '';
      if (!current.departureFrom || current.departureFrom === currentSuggestedOrigin) {
        next.departureFrom = modal.suggestOrigin?.(next) || '';
      }
    }
    return next;
  });
  useEffect(() => {
    if (!tripIconFile || typeof URL.createObjectURL !== 'function') {
      setTripIconPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(tripIconFile);
    setTripIconPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [tripIconFile]);
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(modal.kind === 'trip' ? { ...values, tripIconFile, removeTripIcon } : values);
    } catch (saveError) {
      setError(saveError.message || 'Não foi possível salvar as alterações.');
    } finally {
      setSaving(false);
    }
  };
  return <div className="modal-backdrop" role="presentation" aria-hidden={hidden || undefined} onMouseDown={(event) => !saving && event.target === event.currentTarget && onClose()}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header className="modal-head"><div><p className="eyebrow">{modal.eyebrow || 'PLANEJAMENTO DA VIAGEM'}</p><h2 id="modal-title">{modal.title}</h2></div><button className="icon-btn" onClick={onClose} aria-label="Fechar" disabled={saving}><Icon name="close" /></button></header>
      {(modal.kind === 'stop' || modal.kind === 'newStop') && <p className="stop-date-help">Destinos incluem as datas inicial e final. O check-out é opcional, não conta como dia alocado e, se vazio, considera o dia seguinte ao fim. Em voos, informe partida e chegada: 26→27 pode durar 1 dia. Bate-volta ocupa 1 dia, com ida e retorno na mesma data, sem pernoite. Ao mudar dias, a data final e as etapas consecutivas seguintes são ajustadas.</p>}
      <form onSubmit={submit}>
        {modal.kind === 'localMovement' && <div className="route-search-consent">
          <label><input type="checkbox" checked={placeSearchEnabled} onChange={(event) => setPlaceSearchEnabled(event.target.checked)} /> Buscar lugares no openrouteservice</label>
          <p className="muted">Ao ativar, o texto digitado, a cidade e os países da viagem serão enviados ao openrouteservice. Não pesquise locais confidenciais. Selecione cada resultado para registrar suas coordenadas e desenhar o percurso.</p>
        </div>}
        <div className="form-grid">{modal.fields
          .filter((field) => !field.visible || field.visible(values))
          .filter((field) => !['stop', 'newStop'].includes(modal.kind) || field.name !== 'checkOut' || values.type === 'destination' || !values.type)
          .map((field) => {
            if (modal.kind === 'localMovement' && ['from', 'to'].includes(field.name)) {
              const points = getRoutePoints(values);
              const index = field.name === 'from' ? 0 : points.length - 1;
              return <RoutePointInput key={field.name} label={field.label} point={points[index]} onChange={(point) => setPoint(index, point)}
                token={routeToken} enabled={placeSearchEnabled} city={values.city} country={values.country}
                countries={modal.tripCountries} suggestions={modal.locationSuggestions} />;
            }
            const resolvedField = {
              ...field,
              ...(typeof field.options === 'function' ? { options: field.options(values, locations) } : {}),
              ...(typeof field.suggestions === 'function' ? { suggestions: field.suggestions(values) } : {}),
            };
            const legacyOption = value => resolvedField.type === 'select' && value && !resolvedField.options?.some(option => (option.value || option) === value)
              ? [{ value, label: value }, ...resolvedField.options]
              : resolvedField.options;
            if (modal.kind === 'localMovement' && ['country', 'city'].includes(field.name)) {
              const name = field.name;
              const options = [...legacyOption(values[name]), { value: '__custom__', label: name === 'country' ? 'Outro país...' : 'Outra cidade...' }];
              return <React.Fragment key={name}>
                <Field field={{ ...resolvedField, options }} value={customLocation[name] ? '__custom__' : values[name]} onChange={(_, value) => {
                  setCustomLocation((current) => ({ ...current, [name]: value === '__custom__', ...(name === 'country' ? { city: false } : {}) }));
                  setValue(name, value === '__custom__' ? '' : value);
                }} />
                {customLocation[name] && <Field field={{ name: `${name}Custom`, label: name === 'country' ? 'Outro país' : 'Outra cidade' }}
                  value={values[name]} onChange={(_, value) => setValue(name, value)} />}
              </React.Fragment>;
            }
            return <Field key={field.name} field={{ ...resolvedField, options: legacyOption(values[field.name]) }} value={values[field.name]} onChange={setValue} />;
          })}</div>
        {modal.kind === 'localMovement' && <fieldset className="route-waypoints">
          <legend>Paradas intermediárias (em ordem)</legend>
          <p className="muted">Origem e destino são os pontos inicial e final. Escolha um resultado para cada parada.</p>
          {(values.waypoints || []).map((point, index) => <div className="waypoint-row" key={index}>
            <RoutePointInput label={`Parada ${index + 1}`} point={getRoutePoints(values)[index + 1]} onChange={(selected) => setPoint(index + 1, selected)}
              token={routeToken} enabled={placeSearchEnabled} city={values.city} country={values.country}
              countries={modal.tripCountries} suggestions={modal.locationSuggestions} />
            <button type="button" className="tiny-btn" aria-label={`Subir parada ${index + 1}`} disabled={index === 0} onClick={() => {
              updatePoints((points) => { [points[index], points[index + 1]] = [points[index + 1], points[index]]; return points; });
            }}>↑</button>
            <button type="button" className="tiny-btn" aria-label={`Descer parada ${index + 1}`} disabled={index === values.waypoints.length - 1} onClick={() => {
              updatePoints((points) => { [points[index + 1], points[index + 2]] = [points[index + 2], points[index + 1]]; return points; });
            }}>↓</button>
            <button type="button" className="tiny-btn" aria-label={`Remover parada ${index + 1}`} onClick={() => updatePoints((points) => points.filter((_, position) => position !== index + 1))}>×</button>
          </div>)}
          <button type="button" className="inline-action" disabled={(values.waypoints || []).length >= 48} onClick={() => updatePoints((points) => [...points.slice(0, -1), { label: '', coordinates: null }, points[points.length - 1]])}>Adicionar parada</button>
        </fieldset>}
        {modal.kind === 'trip' && <>
          <IconPicker
            label="Ícone da viagem"
            value={{ icon: values.icon, photoUrl: tripIconPreviewUrl || (!removeTripIcon ? tripIconUrl : null) }}
            onChange={(value) => {
              setValue('icon', value);
              setTripIconFile(null);
              setRemoveTripIcon(Boolean(tripIconPath) && canUploadTripIcon);
              if (tripIconFileRef.current) tripIconFileRef.current.value = '';
            }}
            options={tripIcons}
          />
          {canUploadTripIcon && <div className="field profile-field">
            <label htmlFor="trip-icon-photo">Ou escolha uma imagem (JPEG, PNG ou WebP, até {TRIP_ICON_MAX_SIZE / 1024 / 1024} MiB)</label>
            <div className="profile-photo-control">
              <span className="profile-photo-button"><span aria-hidden="true">Escolher imagem</span><input ref={tripIconFileRef} id="trip-icon-photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="trip-icon-photo-status" disabled={saving} onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  setTripIconFile(file);
                  setRemoveTripIcon(false);
                }
              }} /></span>
              <span id="trip-icon-photo-status" className="profile-photo-status" aria-live="polite">
                {tripIconFile ? `Imagem selecionada: ${tripIconFile.name}` : tripIconPath && !removeTripIcon ? 'Imagem atual selecionada' : 'Nenhum arquivo selecionado'}
              </span>
            </div>
          </div>}
        </>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose} disabled={saving}>Cancelar</button><button type="submit" className="button primary" disabled={saving}>{saving ? 'Salvando...' : modal.item ? 'Salvar alterações' : 'Adicionar'}</button></div>
      </form>
    </section>
  </div>;
}

export default FormModal;
