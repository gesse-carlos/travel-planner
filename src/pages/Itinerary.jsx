import React, { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Empty from '../components/Empty.jsx';
import { addDays, dayDiff, fmtDate } from '../lib/format.js';
import { getStopDateRanges, sortStopsByDate } from '../lib/stops.js';

function Itinerary({ state, onAdd, onEdit, onDelete, onMove, onNoteChange }) {
  const [selected, setSelected] = useState('');
  const [monthOffset, setMonthOffset] = useState(0);
  const dates = useMemo(() => {
    const start = new Date(`${state.trip.startDate}T12:00:00`);
    start.setMonth(start.getMonth() + monthOffset);
    const first = new Date(start.getFullYear(), start.getMonth(), 1, 12);
    const last = new Date(start.getFullYear(), start.getMonth() + 1, 0, 12);
    const mondayOffset = (first.getDay() + 6) % 7;
    const rows = [];
    for (let cursor = 0; cursor < mondayOffset; cursor++) rows.push(null);
    for (let day = 1; day <= last.getDate(); day++) rows.push(`${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
    return { rows, label: new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(first), year: first.getFullYear(), month: first.getMonth() };
  }, [state.trip.startDate, monthOffset]);
  const currentDate = selected || state.trip.startDate;
  const destination = useMemo(() => {
    return sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate))
      .find((stop) => stop.type !== 'flight' && currentDate >= stop.startDate && currentDate <= stop.endDate) || null;
  }, [state.stops, state.trip.startDate, currentDate]);
  const activities = state.activities
    .filter((item) => item.date === currentDate)
    .sort((first, second) => (first.order ?? Number.MAX_SAFE_INTEGER) - (second.order ?? Number.MAX_SAFE_INTEGER) || (first.time || '').localeCompare(second.time || '') || first.name.localeCompare(second.name, 'pt-BR'));
  return <div className="itinerary-layout"><section className="panel calendar-panel"><div className="section-top"><div><p className="eyebrow">CALENDÁRIO MENSAL</p><h2>{dates.label}</h2></div><div className="calendar-nav"><button className="tiny-btn" onClick={() => setMonthOffset((value) => value - 1)} aria-label="Mês anterior">‹</button><button className="tiny-btn" onClick={() => setMonthOffset((value) => value + 1)} aria-label="Próximo mês">›</button></div></div><div className="calendar-grid">{['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((label) => <span className="weekday" key={label}>{label}</span>)}{dates.rows.map((date, index) => <button key={date || `blank-${index}`} disabled={!date} className={`calendar-day ${date === currentDate ? 'selected-day' : ''} ${date && (date < state.trip.startDate || date > addDays(state.trip.startDate, state.trip.totalDays - 1)) ? 'outside-trip' : ''}`} onClick={() => date && setSelected(date)}>{date ? Number(date.slice(-2)) : ''}{date && state.activities.some((item) => item.date === date) && <i />}</button>)}</div><div className="calendar-legend"><span><i className="calendar-dot" /> Dia selecionado</span><span>• Atividades salvas</span></div></section>
    <section className="panel day-panel"><div className="section-top"><div><p className="eyebrow">DETALHES DO DIA</p><h2>{fmtDate(currentDate, { weekday: 'long', day: '2-digit', month: 'long' })}</h2><p className="muted">{destination ? `${destination.city || destination.name} · Dia da viagem ${dayDiff(state.trip.startDate, currentDate)}` : 'Data fora do cronograma atual'}</p></div><button className="button primary" onClick={() => onAdd(currentDate, destination?.city || '')}><Icon name="plus" /> Adicionar atividade</button></div>
      <div className="day-activities">{activities.length ? activities.map((item, index) => <article className="day-activity" key={item.id}><span className="activity-time">{item.time || '—'}</span><div className="activity-card"><div><strong>{item.name}</strong><small>{item.category || 'Atividade'} · {item.city || destination?.city || 'Destino não informado'}</small></div><div className="record-tools"><button className="icon-btn" aria-label={`Mover ${item.name} para cima`} onClick={() => onMove(item.id, -1, activities)} disabled={index === 0}>↑</button><button className="icon-btn" aria-label={`Mover ${item.name} para baixo`} onClick={() => onMove(item.id, 1, activities)} disabled={index === activities.length - 1}>↓</button><button className="icon-btn" aria-label={`Editar ${item.name}`} onClick={() => onEdit(item)}><Icon name="edit" size={15} /></button><button className="icon-btn danger-text" aria-label={`Remover ${item.name}`} onClick={() => onDelete(item.id)}><Icon name="trash" size={15} /></button></div>{item.notes && <p>{item.notes}</p>}</div></article>) : <Empty icon="calendar" title="Dia sem atividades" text="Adicione passeios, refeições e notas de deslocamento para este dia." />}</div>
      <label className="field transport-note"><span>Notas de transporte do dia</span><textarea rows={3} value={state.dayNotes?.[currentDate] || ''} onChange={(event) => onNoteChange(currentDate, event.target.value)} placeholder="Registre conexões, pontos de encontro e observações..." /></label>
    </section></div>;
}

export default Itinerary;
