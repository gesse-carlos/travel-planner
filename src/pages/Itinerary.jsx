import React, { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Empty from '../components/Empty.jsx';
import { addDays, dayDiff, fmtDate } from '../lib/format.js';
import { getStopDateRanges, sortStopsByDate } from '../lib/stops.js';
import DirectionsDetails from '../components/DirectionsDetails.jsx';
import { currency } from '../lib/format.js';
import {
  getActivityLocation,
  getMatchingMovementLegs,
  getMovementTotal,
  getPreferredMovements,
  getStayLocation,
  getSuggestedStay,
} from '../lib/movements.js';
import { getMonthCalendar, getMonthStartDate } from '../features/itinerary/domain/itineraryDates.js';

const MovementLeg = ({ from, to, movements, travelers, onPlan }) => {
  if (!from || !to) return null;
  const routes = getPreferredMovements(getMatchingMovementLegs(movements, from, to));
  return <article className="day-movement-leg">
    <span className="movement-leg-icon"><Icon name="arrow" size={15} /></span>
    <div className="movement-leg-content">
      <strong>{from} → {to}</strong>
      {routes.length ? routes.map((route) => <span key={route.id}>
        {route.isRouteSegment ? 'Trecho de uma rota cadastrada' : <>{route.mode || 'Meio não informado'} · {route.distance ? `${route.distance} km informados` : 'Distância não informada'}
        {' · '}{route.duration || 'Duração não informada'}
        {' · '}{getMovementTotal(route, travelers) ? currency(getMovementTotal(route, travelers), route.currency) : 'Custo não informado'}</>}
      </span>) : <span>Deslocamento ainda não planejado</span>}
      <DirectionsDetails movements={movements} from={from} to={to} travelers={travelers} onPlan={onPlan} />
    </div>
  </article>;
};

function Itinerary({ state, tripIdentity = 'local', onAdd, onEdit, onDelete, onMove, onNoteChange, onPlanMovement, travelers = 1 }) {
  const [selected, setSelected] = useState('');
  const [monthOffset, setMonthOffset] = useState(0);
  const dates = useMemo(() => getMonthCalendar(state.trip.startDate, monthOffset), [state.trip.startDate, monthOffset]);
  useEffect(() => {
    setSelected(state.trip.startDate);
    setMonthOffset(0);
  }, [tripIdentity, state.trip.startDate]);
  const currentDate = selected || state.trip.startDate;
  const destination = useMemo(() => {
    return sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate))
      .filter((stop) => stop.type !== 'flight' && currentDate >= stop.startDate && currentDate <= stop.endDate).at(-1) || null;
  }, [state.stops, state.trip.startDate, currentDate]);
  const activities = state.activities
    .filter((item) => item.date === currentDate)
    .sort((first, second) => (first.order ?? Number.MAX_SAFE_INTEGER) - (second.order ?? Number.MAX_SAFE_INTEGER) || (first.time || '').localeCompare(second.time || '') || first.name.localeCompare(second.name, 'pt-BR'));
  const stay = getSuggestedStay(state.stays, {
    city: destination?.city || activities[0]?.city || '',
    date: currentDate,
  });
  const stayLocation = getStayLocation(stay);
  const movements = state.localMovements || [];
  const changeMonth = (delta) => {
    setMonthOffset((value) => {
      const next = value + delta;
      setSelected(getMonthStartDate(state.trip.startDate, next));
      return next;
    });
  };
  return <div className="itinerary-layout"><section className="panel calendar-panel"><div className="section-top"><div><p className="eyebrow">CALENDÁRIO MENSAL</p><h2>{dates.label}</h2></div><div className="calendar-nav"><button className="tiny-btn" onClick={() => changeMonth(-1)} aria-label="Mês anterior">‹</button><button className="tiny-btn" onClick={() => changeMonth(1)} aria-label="Próximo mês">›</button></div></div><div className="calendar-grid">{['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((label) => <span className="weekday" key={label}>{label}</span>)}{dates.rows.map((date, index) => {
    const activityCount = date ? state.activities.filter((item) => item.date === date).length : 0;
    const accessibleDate = date ? fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return <button
      key={date || `blank-${index}`}
      disabled={!date}
      className={`calendar-day ${date === currentDate ? 'selected-day' : ''} ${date && (date < state.trip.startDate || date > addDays(state.trip.startDate, state.trip.totalDays - 1)) ? 'outside-trip' : ''}`}
      aria-label={date ? `${accessibleDate}, ${date === currentDate ? 'selecionado' : 'não selecionado'}, ${activityCount ? `${activityCount} ${activityCount === 1 ? 'atividade' : 'atividades'}` : 'sem atividades'}` : undefined}
      aria-pressed={date ? date === currentDate : undefined}
      onClick={() => date && setSelected(date)}
    >{date ? Number(date.slice(-2)) : ''}{activityCount > 0 && <i aria-hidden="true" />}</button>;
  })}</div><div className="calendar-legend"><span><i className="calendar-dot" /> Dia selecionado</span><span>• Atividades salvas</span></div></section>
    <section className="panel day-panel"><div className="section-top"><div><p className="eyebrow">DETALHES DO DIA</p><h2>{fmtDate(currentDate, { weekday: 'long', day: '2-digit', month: 'long' })}</h2><p className="muted">{destination ? `${destination.city || destination.name} · Dia da viagem ${dayDiff(state.trip.startDate, currentDate)}` : 'Data fora do cronograma atual'}</p></div><button className="button primary" onClick={() => onAdd(currentDate, destination?.city || '')}><Icon name="plus" /> Adicionar atividade</button></div>
      <div className="day-activities">{activities.length ? <>
        {stayLocation && <p className="itinerary-stay-context">Hospedagem do dia: <strong>{stayLocation}</strong></p>}
        {activities.map((item, index) => {
          const previousActivity = activities[index - 1];
          const from = previousActivity ? getActivityLocation(previousActivity) : (item.departureFrom || stayLocation);
          const to = getActivityLocation(item);
          const directFromStay = item.departureFrom || stayLocation;
          return <React.Fragment key={item.id}>
            {from && to && <MovementLeg from={from} to={to} movements={movements} travelers={travelers} onPlan={() => onPlanMovement({
              from, to, category: previousActivity ? 'Atividade → atividade' : 'Hospedagem → atividade',
              city: item.city || destination?.city || '', country: item.country || destination?.country || '',
              date: currentDate, preferred: true,
            })} />}
            <article className="day-activity"><span className="activity-time">{item.time || '—'}</span><div className="activity-card"><div><strong>{item.name}</strong><small>{item.category || 'Atividade'} · {item.city || destination?.city || 'Destino não informado'}</small></div><div className="record-tools"><button className="icon-btn" aria-label={`Mover ${item.name} para cima`} onClick={() => onMove(item.id, -1, activities)} disabled={index === 0}>↑</button><button className="icon-btn" aria-label={`Mover ${item.name} para baixo`} onClick={() => onMove(item.id, 1, activities)} disabled={index === activities.length - 1}>↓</button><button className="icon-btn" aria-label={`Editar ${item.name}`} onClick={() => onEdit(item)}><Icon name="edit" size={15} /></button><button className="icon-btn danger-text" aria-label={`Remover ${item.name}`} onClick={() => onDelete(item.id)}><Icon name="trash" size={15} /></button></div>{item.notes && <p>{item.notes}</p>}
              <DirectionsDetails movements={movements} from={directFromStay} to={to} travelers={travelers} onPlan={() => onPlanMovement({
                from: directFromStay, to, category: 'Hospedagem → atividade',
                city: item.city || destination?.city || '', country: item.country || destination?.country || '',
                date: currentDate, preferred: true,
              })} />
            </div></article>
          </React.Fragment>;
        })}
        {stayLocation && <MovementLeg from={getActivityLocation(activities[activities.length - 1])} to={stayLocation} movements={movements} travelers={travelers} onPlan={() => onPlanMovement({
          from: getActivityLocation(activities[activities.length - 1]), to: stayLocation,
          category: 'Atividade → hospedagem', city: destination?.city || '', country: destination?.country || '',
          date: currentDate, preferred: true,
        })} />}
      </> : <Empty icon="calendar" title="Dia sem atividades" text="Adicione passeios, refeições e notas de deslocamento para este dia." />}</div>
      <label className="field transport-note"><span>Notas de transporte do dia</span><textarea rows={3} value={state.dayNotes?.[currentDate] || ''} onChange={(event) => onNoteChange(currentDate, event.target.value)} placeholder="Registre conexões, pontos de encontro e observações..." /></label>
    </section></div>;
}

export default Itinerary;
