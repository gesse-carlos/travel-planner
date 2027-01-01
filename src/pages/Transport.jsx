import React, { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import RecordCard from '../components/RecordCard.jsx';
import Empty from '../components/Empty.jsx';
import { getGoogleMapsUrl } from '../features/transport/import/googleMapsRoute.js';
import { currency, fmtDate } from '../lib/format.js';
import {
  buildGoogleMapsUrl,
  getMovementTotal,
  getPreferredMovements,
  getTransferSuggestions,
} from '../features/transport/domain/movementRules.js';

const modes = ['A pé', 'Metrô', 'Ônibus', 'Trem', 'Avião', 'Carro', 'Táxi / aplicativo', 'Barco', 'Bicicleta', 'Outro'];
const statuses = ['Não confirmado', 'A confirmar', 'Confirmado'];

const modeIcon = (mode = '') => {
  const value = mode.toLocaleLowerCase('pt-BR');
  if (value.includes('avi')) return 'plane';
  if (value.includes('trem')) return 'train';
  if (value.includes('metr')) return 'metro';
  if (value.includes('ônibus') || value.includes('onibus')) return 'bus';
  if (value.includes('carro') || value.includes('táxi') || value.includes('taxi')) return 'car';
  if (value.includes('pé')) return 'walk';
  return 'train';
};

const getCity = (item) => item.city || item.destinationCity || '';
const getAmount = (item, travelers) => getMovementTotal(item, travelers);

function MovementSummary({ movements, travelers }) {
  const selectedRoutes = getPreferredMovements(movements);
  const summarize = (key) => {
    const groups = new Map();
    selectedRoutes.forEach((item) => {
      const value = item[key] || 'Não informado';
      const currencyCode = item.currency || 'BRL';
      const groupKey = `${value}::${currencyCode}`;
      groups.set(groupKey, {
        label: value,
        currency: currencyCode,
        total: (groups.get(groupKey)?.total || 0) + getAmount(item, travelers),
      });
    });
    return [...groups.values()].filter((item) => item.total > 0);
  };
  const totals = new Map();
  selectedRoutes.forEach((item) => {
    const currencyCode = item.currency || 'BRL';
    totals.set(currencyCode, (totals.get(currencyCode) || 0) + getAmount(item, travelers));
  });
  const totalText = [...totals.entries()].filter(([, amount]) => amount > 0)
    .map(([code, amount]) => currency(amount, code)).join(' · ');
  const categories = [
    ['Data', summarize('date')],
    ['Cidade', summarize('city')],
    ['País', summarize('country')],
  ];

  if (!totalText) return null;
  return <section className="movement-summary" aria-label="Custos de deslocamentos preferenciais">
    <div><span>Custo dos trajetos preferenciais</span><strong>{totalText}</strong></div>
    {categories.map(([label, items]) => items.length > 0 && <div key={label}>
      <span>Total por {label.toLocaleLowerCase('pt-BR')}</span>
      {items.slice(0, 4).map((item) => <small key={`${label}-${item.label}-${item.currency}`}>
        {label === 'Data' && item.label !== 'Não informado' ? fmtDate(item.label) : item.label}: {currency(item.total, item.currency)}
      </small>)}
    </div>)}
    <p>Custos de alternativas não preferenciais não são somados. Valores sem taxa manual permanecem na moeda local.</p>
  </section>;
}

function Transport({
  state,
  openForm,
  removeItem,
  preferMovement,
  duplicateMovement,
  invertMovement,
  duplicateTransport,
  invertTransport,
  planTransfer,
  travelers = 1,
}) {
  const [tab, setTab] = useState('between');
  const tabRefs = React.useRef({});
  const [filters, setFilters] = useState({ country: '', city: '', date: '', type: '', mode: '', status: '' });
  const allItems = tab === 'between' ? state.transports : (state.localMovements || []);
  const transferSuggestions = useMemo(() => getTransferSuggestions(state), [state.transports, state.stays]);
  const cities = [...new Set([
    ...allItems.map(getCity),
    ...(tab === 'local' ? (state.stays || []).map((stay) => stay.city) : []),
    ...(tab === 'local' ? transferSuggestions.map((suggestion) => suggestion.city) : []),
  ].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const countries = [...new Set([
    ...allItems.map((item) => item.country),
    ...(tab === 'local' ? (state.stays || []).map((stay) => stay.country) : []),
  ].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const typeOptions = [...new Set(allItems.map((item) => tab === 'between' ? item.routeType : item.category).filter(Boolean))];
  const filteredItems = allItems.filter((item) =>
    (!filters.country || item.country === filters.country)
    && (!filters.city || getCity(item) === filters.city)
    && (!filters.date || item.date === filters.date)
    && (!filters.type || (tab === 'between' ? item.routeType : item.category) === filters.type)
    && (!filters.mode || item.mode === filters.mode)
    && (!filters.status || (item.status || 'Não confirmado') === filters.status),
  );
  const filteredSuggestions = transferSuggestions.filter((suggestion) =>
    (!filters.city || suggestion.city === filters.city)
    && (!filters.country || suggestion.country === filters.country)
    && (!filters.date || suggestion.date === filters.date),
  );

  const clearFilters = () => setFilters({ country: '', city: '', date: '', type: '', mode: '', status: '' });
  const tabIds = ['between', 'local'];
  const selectTab = (nextTab, focus = false) => {
    setTab(nextTab);
    if (focus) tabRefs.current[nextTab]?.focus();
  };
  const handleTabKeyDown = (event, currentTab) => {
    const currentIndex = tabIds.indexOf(currentTab);
    let nextIndex = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % tabIds.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + tabIds.length) % tabIds.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabIds.length - 1;
    if (nextIndex == null) return;
    event.preventDefault();
    selectTab(tabIds[nextIndex], true);
  };
  const filtersContent = <div className="transport-filters" aria-label="Filtros de transportes">
    <label>País<select value={filters.country} onChange={(event) => setFilters((current) => ({ ...current, country: event.target.value }))}>
      <option value="">Todos</option>{countries.map((country) => <option key={country}>{country}</option>)}
    </select></label>
    <label>Cidade<select value={filters.city} onChange={(event) => setFilters((current) => ({ ...current, city: event.target.value }))}>
      <option value="">Todas</option>{cities.map((city) => <option key={city}>{city}</option>)}
    </select></label>
    <label>Data<input type="date" value={filters.date} onChange={(event) => setFilters((current) => ({ ...current, date: event.target.value }))} /></label>
    <label>Tipo<select value={filters.type} onChange={(event) => setFilters((current) => ({ ...current, type: event.target.value }))}>
      <option value="">Todos</option>{typeOptions.map((type) => <option key={type}>{type}</option>)}
    </select></label>
    <label>Meio<select value={filters.mode} onChange={(event) => setFilters((current) => ({ ...current, mode: event.target.value }))}>
      <option value="">Todos</option>{modes.map((mode) => <option key={mode}>{mode}</option>)}
    </select></label>
    <label>Status<select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>
      <option value="">Todos</option>{statuses.map((status) => <option key={status}>{status}</option>)}
    </select></label>
    <button className="inline-action" type="button" onClick={clearFilters}>Limpar filtros</button>
  </div>;

  return <section className="panel content-panel">
    <div className="section-top">
      <div><p className="eyebrow">DESLOCAMENTOS</p><h2>Transportes e rotas</h2>
        <p className="muted">Trechos e custos são editáveis manualmente; nenhum tempo, distância ou tarifa é estimado sem uma fonte configurada.</p>
      </div>
      <button className="button primary" onClick={() => openForm(tab === 'between' ? 'transport' : 'localMovement', null, { includeInBudget: true })}>
        <Icon name="plus" /> {tab === 'between' ? 'Adicionar trecho' : 'Adicionar deslocamento local'}
      </button>
    </div>
    <div className="transport-tabs" role="tablist" aria-label="Seções de transportes">
      <button ref={(element) => { tabRefs.current.between = element; }} id="transport-tab-between" type="button" role="tab" aria-selected={tab === 'between'} aria-controls="transport-panel-between" tabIndex={tab === 'between' ? 0 : -1} className={tab === 'between' ? 'active-transport-tab' : ''} onClick={() => selectTab('between')} onKeyDown={(event) => handleTabKeyDown(event, 'between')}>Transportes entre destinos</button>
      <button ref={(element) => { tabRefs.current.local = element; }} id="transport-tab-local" type="button" role="tab" aria-selected={tab === 'local'} aria-controls="transport-panel-local" tabIndex={tab === 'local' ? 0 : -1} className={tab === 'local' ? 'active-transport-tab' : ''} onClick={() => selectTab('local')} onKeyDown={(event) => handleTabKeyDown(event, 'local')}>Deslocamentos locais</button>
    </div>
    <div id={`transport-panel-${tab}`} role="tabpanel" aria-labelledby={`transport-tab-${tab}`} tabIndex="0">
    {tab === 'between' && <div className="alert info-alert"><Icon name="info" /><span>Para transportes entre destinos, distâncias, horários, duração e custos devem ser informados manualmente.</span></div>}
    {filtersContent}
    {tab === 'between' ? <>
      <MovementSummary movements={filteredItems} travelers={travelers} />
      {filteredItems.length ? <div className="record-grid">{filteredItems.map((item) => {
        const title = item.name || `${item.from} → ${item.to}`;
        const mapUrl = buildGoogleMapsUrl(item.departurePoint || item.from, item.arrivalPoint || item.to);
        const transfer = transferSuggestions.find((suggestion) => suggestion.transportId === item.id && suggestion.type === 'arrival');
        return <RecordCard key={item.id} item={{ ...item, name: title }} icon={modeIcon(item.mode)} onEdit={() => openForm('transport', item)} onDelete={() => removeItem('transports', item.id)} extra={<div className="movement-actions">
          <button className="tiny-btn" data-action-tooltip="Duplicar" aria-label={`Duplicar ${title}`} onClick={() => duplicateTransport(item)}>⧉</button>
          <button className="tiny-btn" data-action-tooltip="Inverter trajeto" aria-label={`Inverter ${title}`} onClick={() => invertTransport(item)}>⇄</button>
        </div>}>
          <div className="route-pair"><strong>{item.departurePoint || item.from}</strong><Icon name="arrow" size={15} /><strong>{item.arrivalPoint || item.to}</strong></div>
          <span>{item.routeType || 'Transporte entre destinos'} · {item.mode || 'Meio não informado'} · {fmtDate(item.date)} {item.time || ''}</span>
          <span className={`badge ${item.status === 'Confirmado' ? 'good' : 'pending'}`}>{item.status || 'Não confirmado'}</span>
          {(item.distance || item.duration) && <span>{item.distance ? `${item.distance} km informados` : 'Distância não informada'} · {item.duration || 'Duração não informada'}</span>}
          {(item.pricePerPerson || item.priceTotal || item.price) && <span>
            {item.pricePerPerson ? `${currency(item.pricePerPerson, item.currency)} por pessoa · ` : ''}
            {currency(item.priceTotal || item.price || getAmount(item, travelers), item.currency)}
          </span>}
          {item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir reserva</a>}
          {mapUrl && <a href={mapUrl} target="_blank" rel="noreferrer">Ver locais no Google Maps</a>}
          {item.notes && <p>{item.notes}</p>}
          {transfer && <button className="inline-action" onClick={() => planTransfer(transfer)}>Planejar trecho da chegada à hospedagem</button>}
        </RecordCard>;
      })}</div> : <Empty icon="train" title="Nenhum transporte entre destinos" text="Registre voos, trens, ônibus e outros trechos com horários, reservas e custos informados." />}
    </> : <>
      <h3 className="subheading">Chegada e saída dos destinos</h3>
      <p className="muted">Sugestões derivadas dos pontos de embarque/desembarque dos transportes e das hospedagens cadastradas; confira o endereço antes de salvar.</p>
      {filteredSuggestions.length ? <div className="record-grid">{filteredSuggestions.map((suggestion) => <article className="transfer-suggestion" key={suggestion.id}>
        <span className="record-icon"><Icon name={suggestion.type === 'arrival' ? 'train' : 'arrow'} /></span>
        <div><strong>{suggestion.title}</strong><small>{suggestion.type === 'arrival' ? 'Chegada ao destino' : 'Saída do destino'} · {fmtDate(suggestion.date)}</small></div>
        <button className="button secondary" onClick={() => planTransfer(suggestion)}>Planejar trecho</button>
      </article>)}</div> : <Empty icon="pin" title="Sem sugestões de chegada ou saída" text="Cadastre hospedagens e transportes com cidades de origem/destino correspondentes." />}
      <h3 className="subheading">Trajetos locais</h3>
      <p className="muted">Cole um link de rota do Google Maps e confira os pontos em ordem. O link abre a rota original no Google Maps.</p>
      <MovementSummary movements={filteredItems} travelers={travelers} />
      {filteredItems.length ? <div className="record-grid">{filteredItems.map((item) => {
        const title = item.name || `${item.from} → ${item.to}`;
        const mapUrl = item.mapsUrl
          ? (getGoogleMapsUrl(item.mapsUrl) ? item.mapsUrl : '')
          : buildGoogleMapsUrl(item.from, item.to);
        const points = [item.from, ...(item.waypoints || []), item.to].filter(Boolean);
        return <RecordCard key={item.id} item={{ ...item, name: title }} icon={modeIcon(item.mode)} onEdit={() => openForm('localMovement', item)} onDelete={() => removeItem('localMovements', item.id)} extra={<div className="movement-actions">
          {!item.preferred && <button className="tiny-btn" data-action-tooltip="Definir como preferencial" aria-label={`Preferir ${title}`} onClick={() => preferMovement(item.id)}>☆</button>}
          <button className="tiny-btn" data-action-tooltip="Duplicar" aria-label={`Duplicar ${title}`} onClick={() => duplicateMovement(item)}>⧉</button>
          <button className="tiny-btn" data-action-tooltip="Inverter trajeto" aria-label={`Inverter ${title}`} onClick={() => invertMovement(item)}>⇄</button>
        </div>}>
          <ol className="movement-timeline" aria-label="Pontos do trajeto">
            {points.map((point, index) => <li key={`${index}-${point}`}><span className="movement-timeline-dot" aria-hidden="true" /><strong>{point}</strong></li>)}
          </ol>
          <span>{item.category || 'Personalizado'} · {item.mode || 'Meio não informado'} · {fmtDate(item.date)}</span>
          <span className={`badge ${item.status === 'Confirmado' ? 'good' : 'pending'}`}>{item.status || 'Não confirmado'}</span>
          {item.preferred && <span className="badge good">Alternativa preferencial</span>}
          {(item.distance || item.duration) && <span>{item.distance ? `${item.distance} km informados` : ''}{item.distance && item.duration ? ' · ' : ''}{item.duration || ''}</span>}
          {(item.pricePerPerson || getAmount(item, travelers)) && <span>{item.pricePerPerson ? `${currency(item.pricePerPerson, item.currency)} por pessoa` : ''}{item.pricePerPerson && getAmount(item, travelers) ? ' · ' : ''}{getAmount(item, travelers) ? currency(getAmount(item, travelers), item.currency) : ''}</span>}
          {item.exchangeRate && <span>Conversão manual: {currency(getAmount(item, travelers) * Number(item.exchangeRate), item.exchangeCurrency || 'BRL')}</span>}
          {item.boardingPoint && <span>Embarque: {item.boardingPoint}</span>}{item.arrivalPoint && <span>Desembarque: {item.arrivalPoint}</span>}
          {item.lines && <span>Linhas: {item.lines}</span>}{item.transfers && <span>Baldeações: {item.transfers}</span>}{item.walking && <span>Trechos a pé: {item.walking}</span>}
          {item.payment && <span>Pagamento: {item.payment}</span>}{item.instructions && <p>{item.instructions}</p>}{item.notes && <p>{item.notes}</p>}
          {item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir link / reserva</a>}
          {mapUrl && <a href={mapUrl} target="_blank" rel="noreferrer">Ver rota no Google Maps</a>}
          <div className="directions-alternatives"><strong>Outras alternativas deste trajeto</strong>
            {(state.localMovements || []).filter((alternative) => (alternative.routeKey || alternative.id) === (item.routeKey || item.id) && alternative.id !== item.id).map((alternative) => (
              <span key={alternative.id}>{alternative.mode || 'Meio não informado'} · {alternative.duration || 'Duração não informada'} · {alternative.preferred ? 'Preferencial' : 'Alternativa'}</span>
            ))}
            {!((state.localMovements || []).some((alternative) => (alternative.routeKey || alternative.id) === (item.routeKey || item.id) && alternative.id !== item.id)) && <span>Sem alternativas adicionais</span>}
          </div>
        </RecordCard>;
      })}</div> : <Empty icon="pin" title="Nenhum deslocamento local" text="Planeje chegadas, saídas e trajetos entre hospedagens e atividades." />}
    </>}
    </div>
  </section>;
}

export default Transport;
