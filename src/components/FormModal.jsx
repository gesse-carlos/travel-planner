import React, { useEffect, useRef, useState } from 'react';
import Dialog, { DialogActions, DialogError } from '../shared/ui/Dialog.jsx';
import Field from './Field.jsx';
import IconPicker, { tripIcons } from './IconPicker.jsx';
import { getCountryCode } from '../data/countries.js';
import { addDays, currency } from '../lib/format.js';
import { TRIP_ICON_MAX_SIZE } from '../lib/tripIcon.js';
import { getRoutePoints } from '../features/transport/domain/movementRules.js';
import { getGoogleMapsUrl, importGoogleMapsRoute } from '../features/transport/import/googleMapsRoute.js';

function FormModal({ modal, onClose, onSave, hidden = false, canUploadTripIcon = false, tripIconPath = null, tripIconUrl = null, locations, locationStatus, onRetryLocations, budgetTravelerOptions = [], budgetSharedTrip = false, budgetMemberStatus = 'ready', budgetMemberError = '', budgetMemberCount = 0, onRetryBudgetMembers }) {
  const [values, setValues] = useState(modal.item || modal.initialValues || {});
  const hasLocations = locations && ['activity', 'stay', 'stop', 'newStop', 'localMovement'].includes(modal.kind);
  const useCanonicalLocations = hasLocations && modal.kind !== 'localMovement';
  const [tripIconFile, setTripIconFile] = useState(null);
  const [removeTripIcon, setRemoveTripIcon] = useState(false);
  const [tripIconPreviewUrl, setTripIconPreviewUrl] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [importedPoints, setImportedPoints] = useState(null);
  const [importStatus, setImportStatus] = useState('');
  const [customLocation, setCustomLocation] = useState({ country: false, city: false });
  const tripIconFileRef = useRef(null);
  const initialMapsUrl = useRef((modal.item || modal.initialValues || {}).mapsUrl || '');
  const applyPoints = (current, points) => ({
    ...current,
    from: points[0],
    to: points[points.length - 1],
    waypoints: points.slice(1, -1),
    routePoints: points.map((label) => ({ label, coordinates: null })),
    walkingRoute: null,
  });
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
  const setValue = (name, value) => {
    setFieldErrors((errors) => {
      if (!errors[name]) return errors;
      const next = { ...errors };
      delete next[name];
      return next;
    });
    setError('');
    return setValues((current) => {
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
  };
  const focusField = (name) => {
    if (!name) return;
    window.setTimeout(() => {
      const activeDialog = [...document.querySelectorAll('[role="dialog"]')]
        .reverse()
        .find((dialog) => !dialog.closest('[aria-hidden="true"]'));
      const field = document.getElementById(name);
      if (field && (!activeDialog || activeDialog.contains(field))) field.focus();
    }, 0);
  };
  useEffect(() => {
    if (modal.kind !== 'localMovement' || !values.mapsUrl || values.mapsUrl === initialMapsUrl.current) {
      setImportedPoints(null);
      setImportStatus('');
      return undefined;
    }
    const controller = new AbortController();
    setImportedPoints(null);
    setImportStatus('Verificando link...');
    const timer = setTimeout(async () => {
      try {
        const points = await importGoogleMapsRoute(values.mapsUrl, controller.signal);
        if (controller.signal.aborted) return;
        setImportedPoints(points);
        setImportStatus('Locais identificados. Confira a ordem antes de salvar.');
        setValues((current) => getRoutePoints(current).some((point) => point.label.trim())
          ? current : applyPoints(current, points));
      } catch (importError) {
        if (!controller.signal.aborted) setImportStatus(importError.message || 'Não foi possível ler o link. Preencha os pontos manualmente.');
      }
    }, 500);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [modal.kind, values.mapsUrl]);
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
    if (modal.kind === 'localMovement' && values.mapsUrl && !getGoogleMapsUrl(values.mapsUrl)) {
      const message = 'Informe um link HTTPS válido do Google Maps ou deixe o campo vazio.';
      setFieldErrors({ mapsUrl: message });
      focusField('mapsUrl');
      return;
    }
    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      await onSave(modal.kind === 'trip' ? { ...values, tripIconFile, removeTripIcon } : values);
    } catch (saveError) {
      const nextFieldErrors = saveError.fieldErrors || {};
      setFieldErrors(nextFieldErrors);
      setError(Object.keys(nextFieldErrors).length ? '' : (saveError.message || 'Não foi possível salvar as alterações.'));
      focusField(Object.keys(nextFieldErrors)[0]);
    } finally {
      setSaving(false);
    }
  };
  return <Dialog titleId="modal-title" title={modal.title} eyebrow={modal.eyebrow || undefined} hidden={hidden} busy={saving} onClose={onClose}>
      {(modal.kind === 'stop' || modal.kind === 'newStop') && <p className="stop-date-help">Destinos usam Check-in e Check-out. As diárias são calculadas pela diferença entre as datas: a noite do check-out fica disponível para a próxima etapa. Voos e transportes só têm partida e chegada e não consomem noites da viagem. Bate-volta acontece dentro de uma etapa escolhida, com ida e retorno na mesma data e sem pernoite. Viagens antigas sem check-out continuam preservadas até uma edição explícita.</p>}
      {modal.kind === 'budget' && budgetSharedTrip && budgetMemberStatus === 'loading' && <p className="stop-date-help" role="status">Carregando os participantes da viagem. A opção Compartilhado continua disponível.</p>}
      {modal.kind === 'budget' && budgetSharedTrip && budgetMemberStatus === 'error' && <div className="stop-date-help" role="alert">
        <p>{budgetMemberError || 'Não foi possível verificar os participantes da viagem.'} A opção Compartilhado continua disponível.</p>
        <button type="button" className="inline-action" onClick={onRetryBudgetMembers}>Tentar carregar participantes novamente</button>
      </div>}
      {modal.kind === 'budget' && budgetSharedTrip && budgetMemberStatus === 'ready' && budgetMemberCount === 0 && <p className="stop-date-help" role="status">Nenhum participante foi retornado para esta viagem. Você ainda pode usar Compartilhado.</p>}
      {modal.kind === 'budget' && modal.item?.currency && modal.item.currency !== 'BRL' && <div className="legacy-budget-note" role="note">
        <strong>Registro histórico em {modal.item.currency}</strong>
        <p>Previsto original: {currency(modal.item.estimated, modal.item.currency)} · Realizado original: {currency(modal.item.actual, modal.item.currency)}.</p>
        {modal.item.exchangeRate !== undefined && modal.item.exchangeRate !== null && modal.item.exchangeRate !== '' && <p>Taxa registrada: {modal.item.exchangeRate} {modal.item.exchangeCurrency || ''}. Ela e os valores originais serão preservados, mas não entram nos totais em reais.</p>}
        <p>Converta fora do app e informe abaixo os equivalentes em reais. Nada será transferido automaticamente para esses campos.</p>
      </div>}
      {modal.kind === 'budget' && modal.item && !modal.item.currency && <div className="legacy-budget-note" role="note">
        <strong>Moeda original não informada</strong>
        <p>Os valores antigos serão preservados e não entram nos totais em reais até que você informe abaixo os equivalentes calculados fora do app.</p>
        {modal.item.exchangeRate !== undefined && modal.item.exchangeRate !== null && modal.item.exchangeRate !== '' && <p>A taxa histórica ({modal.item.exchangeRate}) também será preservada e não será usada como custo.</p>}
      </div>}
      {modal.kind === 'budget' && modal.item?.currency === 'BRL' && modal.item.exchangeRate !== undefined && modal.item.exchangeRate !== null && modal.item.exchangeRate !== '' && <div className="legacy-budget-note" role="note">
        <strong>Taxa histórica preservada</strong>
        <p>Este registro contém uma taxa manual antiga ({modal.item.exchangeRate}). Ela será mantida como histórico e não será usada como valor previsto ou realizado.</p>
      </div>}
      {hasLocations && <div className="stop-date-help">
        {locationStatus === 'loading' && <p role="status">Carregando catálogo de cidades...</p>}
        {locationStatus === 'error' && <div role="alert">Não foi possível carregar o catálogo completo de cidades. A lista local é limitada. <button type="button" className="inline-action" onClick={onRetryLocations}>Tentar novamente</button></div>}
        <p>Cidades: <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>, via <a href="https://github.com/lutangar/cities.json" target="_blank" rel="noreferrer">cities.json 1.1.67</a>, adaptado para países europeus. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. A cobertura não inclui necessariamente todas as localidades.</p>
      </div>}
      <form onSubmit={submit}>
        <div className="form-grid">{modal.fields
          .filter((field) => !field.visible || field.visible(values))
          .filter((field) => !['stop', 'newStop'].includes(modal.kind) || field.name !== 'checkOut')
          .map((field) => {
            if (modal.kind === 'localMovement' && ['from', 'to'].includes(field.name)) {
              const points = getRoutePoints(values);
              const index = field.name === 'from' ? 0 : points.length - 1;
              return <Field key={field.name} field={{ ...field, suggestions: modal.locationSuggestions }} value={points[index].label}
                error={fieldErrors[field.name]}
                onChange={(_, label) => setPoint(index, { label, coordinates: null })} />;
            }
            let resolvedField = {
              ...field,
              ...(typeof field.options === 'function' ? { options: field.options(values, locations) } : {}),
              ...(typeof field.suggestions === 'function' ? { suggestions: field.suggestions(values) } : {}),
            };
            if (useCanonicalLocations && field.name === 'country') {
              const options = locations.countries.map((country) => ({ value: country.code, label: country.name }));
              if (['stop', 'newStop'].includes(modal.kind)) options.push({ value: 'flight', label: 'Transporte / voo' });
              resolvedField = { ...resolvedField, options };
            } else if (useCanonicalLocations && field.name === 'city') {
              const code = getCountryCode(values.country);
              resolvedField = {
                ...resolvedField,
                type: 'location-search',
                cities: locations.cities[code] || [],
                usedCities: [...new Set([...(modal.usedCities?.[code] || []), values.city].filter(Boolean))],
              };
            }
            if (modal.kind === 'budget' && field.name === 'travelerSelection') {
              resolvedField = { ...resolvedField, options: budgetTravelerOptions };
            }
            if (['stop', 'newStop'].includes(modal.kind) && field.name === 'startDate') {
              resolvedField = {
                ...resolvedField,
                label: (!values.type || values.type === 'destination') ? 'Check-in' : values.type === 'day-trip' ? 'Data do bate-volta' : 'Data inicial / partida',
              };
            }
            if (['stop', 'newStop'].includes(modal.kind) && field.name === 'endDate' && (!values.type || values.type === 'destination')) {
              const checkout = values.checkOut || (values.endDate ? addDays(values.endDate, 1) : '');
              return <Field key="checkOut" field={{ ...resolvedField, name: 'checkOut', label: 'Check-out', type: 'date', required: true }} value={checkout} error={fieldErrors.checkOut} onChange={(name, value) => {
                setValues((current) => ({ ...current, checkOut: value, endDate: value ? addDays(value, -1) : '' }));
                setFieldErrors((errors) => {
                  if (!errors[name]) return errors;
                  const next = { ...errors };
                  delete next[name];
                  return next;
                });
              }} />;
            }
            const isLegacyDestinationEdit = modal.kind === 'stop'
              && Boolean(modal.item)
              && !modal.item.checkOut
              && (!modal.item.type || modal.item.type === 'destination')
              && (!values.type || values.type === 'destination');
            if (['stop', 'newStop'].includes(modal.kind) && field.name === 'days'
              && (!isLegacyDestinationEdit || values.type === 'day-trip' || values.type === 'flight')) return null;
            if (modal.kind === 'localMovement' && ['country', 'city'].includes(field.name)) {
              const name = field.name;
              const options = [...resolvedField.options, { value: '__custom__', label: name === 'country' ? 'Outro país...' : 'Outra cidade...' }];
              return <React.Fragment key={name}>
                <Field field={{ ...resolvedField, options }} value={customLocation[name] ? '__custom__' : values[name]} error={fieldErrors[name]} onChange={(_, value) => {
                  setCustomLocation((current) => ({ ...current, [name]: value === '__custom__', ...(name === 'country' ? { city: false } : {}) }));
                  setValue(name, value === '__custom__' ? '' : value);
                }} />
                {customLocation[name] && <Field field={{ name: `${name}Custom`, label: name === 'country' ? 'Outro país' : 'Outra cidade' }}
                  value={values[name]} error={fieldErrors[name]} onChange={(_, value) => setValue(name, value)} />}
              </React.Fragment>;
            }
            if (modal.kind === 'localMovement' && field.name === 'mapsUrl') return <React.Fragment key={field.name}>
              <Field field={field} value={values.mapsUrl} error={fieldErrors[field.name]} onChange={setValue} />
              {importStatus && <div className="field-wide"><p className="muted" role="status">{importStatus}</p>
                {importedPoints && getRoutePoints(values).some((point) => point.label.trim())
                  && JSON.stringify(getRoutePoints(values).map((point) => point.label)) !== JSON.stringify(importedPoints)
                  && <button type="button" className="inline-action" onClick={() => setValues((current) => applyPoints(current, importedPoints))}>Usar locais identificados</button>}
              </div>}
            </React.Fragment>;
            return <Field key={field.name} field={resolvedField} value={values[field.name]} error={fieldErrors[field.name]} onChange={setValue} />;
          })}</div>
        {modal.kind === 'localMovement' && <fieldset className="route-waypoints">
          <legend>Paradas intermediárias (em ordem)</legend>
          <p className="muted">Confira e ajuste os pontos na ordem desejada.</p>
          {(values.waypoints || []).map((point, index) => <div className="waypoint-row" key={index}>
            <Field field={{ name: `waypoint-${index}`, label: `Parada ${index + 1}`, suggestions: modal.locationSuggestions }} value={point}
              error={fieldErrors[`waypoint-${index}`]}
              onChange={(_, label) => setPoint(index + 1, { label, coordinates: null })} />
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
        <DialogError>{error}</DialogError>
        <DialogActions onClose={onClose} busy={saving}><button type="submit" className="button primary" disabled={saving}>{saving ? 'Salvando...' : modal.item ? 'Salvar alterações' : 'Adicionar'}</button></DialogActions>
      </form>
  </Dialog>;
}

export default FormModal;
