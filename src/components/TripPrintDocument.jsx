import React from 'react';
import { currency, fmtDate } from '../lib/format.js';
import { countryNames } from '../data/countries.js';
import { getPreferredMovements } from '../features/transport/domain/movementRules.js';
import { getStopCheckout, stopNights } from '../lib/stops.js';

const date = (value) => fmtDate(value, { day: '2-digit', month: 'short', year: 'numeric' });
const fields = {
  city: 'Cidade', country: 'País', category: 'Categoria', type: 'Tipo', destination: 'Destino',
  from: 'Origem', to: 'Destino', mode: 'Transporte', date: 'Data', endDate: 'Data final',
  time: 'Horário', duration: 'Duração', address: 'Endereço', checkIn: 'Check-in',
  checkOut: 'Check-out', nights: 'Diárias', status: 'Status', distance: 'Distância (km)',
  traveler: 'Viajante', related: 'Relacionado a', priority: 'Prioridade',
  exchangeRate: 'Taxa manual', exchangeCurrency: 'Moeda da taxa', link: 'Link', notes: 'Notas',
};
const dateFields = new Set(['date', 'endDate', 'checkIn', 'checkOut']);

function Details({ item }) {
  const entries = Object.entries(fields).filter(([key]) => item[key] !== undefined && item[key] !== null && item[key] !== '');
  return <dl className="print-details">
    {entries.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{dateFields.has(key) ? date(item[key]) : item[key]}</dd></div>)}
    {['price', 'estimated', 'actual'].map((key) => item[key] !== undefined && item[key] !== null && item[key] !== '' && <div key={key}><dt>{{ price: 'Valor', estimated: 'Previsto', actual: 'Realizado' }[key]}</dt><dd>{currency(item[key], item.currency)}</dd></div>)}
    {item.favorite && <div><dt>Favorito</dt><dd>Sim</dd></div>}
  </dl>;
}

function Records({ title, items, name = (item) => item.name }) {
  if (!items.length) return null;
  return <section className="print-section"><h2>{title}</h2><div className="print-records">{items.map((item) => <article className="print-record" key={item.id}><h3>{name(item)}</h3><Details item={item} /></article>)}</div></section>;
}

function TripPrintDocument({ state, stopDates, tripEnd }) {
  const notes = Object.entries(state.dayNotes).filter(([, note]) => note?.trim()).sort(([a], [b]) => a.localeCompare(b));
  const localMovements = getPreferredMovements(state.localMovements || []);
  return <article className="trip-print" aria-label="Documento da viagem">
    <header className="print-cover">
      <p className="print-kicker">ROTA · PLANEJADOR DE VIAGENS</p>
      <h1>{state.trip.name}</h1>
      <p className="print-subtitle">Seu roteiro de viagem</p>
      <div className="print-summary">
        <div><span>Período</span><strong>{date(state.trip.startDate)} – {date(tripEnd)}</strong></div>
        <div><span>Duração</span><strong>{state.trip.totalDays} {state.trip.totalDays === 1 ? 'dia' : 'dias'} · {Math.max(0, state.trip.totalDays - 1)} {state.trip.totalDays === 2 ? 'noite' : 'noites'}</strong></div>
        <div><span>Viajantes</span><strong>{state.trip.travelers.join(', ') || 'Não informados'}</strong></div>
      </div>
    </header>
    <section className="print-section">
      <p className="print-kicker">O CAMINHO</p><h2>Cronograma da viagem</h2>
      {stopDates.length ? <ol className="print-timeline">{stopDates.map((stop, index) => <li key={stop.id}>
        <span className="print-step-number">{String(index + 1).padStart(2, '0')}</span>
        <div><span className="print-type">{stop.type === 'flight' ? 'Voo / transporte' : stop.type === 'day-trip' ? 'Bate-volta' : 'Destino'}</span><h3>{stop.name}</h3>
          {stop.type === 'flight' && stop.segment?.trim() && <p>{stop.segment}</p>}
          {(stop.city && stop.city !== stop.name || stop.country && stop.country !== 'flight') && <p>{[stop.city !== stop.name && stop.city, stop.country !== 'flight' && (countryNames[stop.country] || stop.country)].filter(Boolean).join(' · ')}</p>}
          <p><strong>{date(stop.start)}{stop.type !== 'day-trip' && <> → {date(stop.type === 'flight' ? stop.end : getStopCheckout(stop))}</>}</strong>{stop.type !== 'flight' && stop.type !== 'day-trip' && <> · {stopNights(stop)} {stopNights(stop) === 1 ? 'diária' : 'diárias'}</>}{stop.type === 'day-trip' && ` · sem pernoite${stopDates.find((other) => other.id === stop.parentStopId) ? ` · dentro de ${stopDates.find((other) => other.id === stop.parentStopId).name}` : ''}`}</p>
        </div>
      </li>)}</ol> : <p>Nenhuma etapa cadastrada.</p>}
      <p className="print-caption">Destinos mostram check-in → check-out; a diária ocupa a noite desde o check-in até a véspera do check-out. Voos mostram somente partida e chegada.</p>
      <dl className="print-legend" aria-label="Legenda do cronograma">
        <div><dt>Voo / transporte</dt><dd>partida → chegada, sem dias alocados</dd></div>
        <div><dt>Bate-volta</dt><dd>sem pernoite, dentro da etapa indicada</dd></div>
        <div><dt>Destino</dt><dd>check-in → check-out; diárias calculadas pela diferença entre as datas</dd></div>
      </dl>
    </section>
    <Records title="Lugares e atividades" items={state.activities} />
    {notes.length > 0 && <section className="print-section"><h2>Notas por dia</h2>{notes.map(([day, note]) => <article className="print-record" key={day}><h3>{date(day)}</h3><p className="print-note">{note}</p></article>)}</section>}
    <Records title="Hospedagens" items={state.stays} />
    <Records title="Transportes e rotas" items={state.transports} name={(item) => item.name || `${item.from} → ${item.to}`} />
    <Records title="Deslocamentos locais" items={localMovements} name={(item) => item.name || `${item.from} → ${item.to}`} />
    <Records title="Reservas" items={state.reservations} />
    <Records title={`Orçamento · referência ${state.trip.budgetCurrency}`} items={state.budgets} />
    {[['Preparação', state.prepTasks], ['Bagagem', state.packingTasks]].map(([title, tasks]) => tasks.length > 0 && <section className="print-section" key={title}><h2>{title}</h2><ul className="print-tasks">{tasks.map((task) => <li key={task.id}><span>{task.done ? 'Concluído' : 'Pendente'}</span> {task.text}{task.category && ` · ${task.category}`}</li>)}</ul></section>)}
    <Records title="Documentos e notas" items={state.documents} />
    {state.comments.length > 0 && <section className="print-section"><h2>Comentários</h2>{state.comments.map((comment) => <article className="print-record" key={comment.id}>{comment.createdAt && <h3>{date(comment.createdAt.slice(0, 10))}</h3>}<p className="print-note">{comment.text}</p></article>)}</section>}
    <footer className="print-footer">Rota · Planejamento de viagem</footer>
  </article>;
}

export default TripPrintDocument;
