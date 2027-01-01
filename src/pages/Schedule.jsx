import React from 'react';
import Icon from '../components/Icon.jsx';
import FlagIcon from '../components/FlagIcon.jsx';
import { countryStyles } from '../data/countries.js';
import { fmtDate } from '../lib/format.js';
import { allocatedDays, getStopCheckout } from '../lib/stops.js';

export const renderSchedule = ({ state, totalDaysDraft, changeTotalDays, commitTotalDays, tripEnd, onEndDateChange, onStartDateChange, scheduleError, balance, sumDays, stopDates, dateConflicts, addStop, askAllocation, reorderStop, openForm, removeStop }) => <section className="panel schedule-panel">
    <div className="section-top"><div><p className="eyebrow">ITINERÁRIO DA VIAGEM</p><h2>Cronograma de destinos</h2><p className="muted">Defina as datas de cada etapa; a lista segue a data inicial.</p></div><button className="button secondary" onClick={addStop}><Icon name="plus" size={16} /> Adicionar etapa</button></div>
    <div className="trip-settings">
      <label className={`inline-field ${scheduleError?.field === 'startDate' ? 'has-inline-error' : ''}`}>Início <input type="date" value={state.trip.startDate} aria-invalid={scheduleError?.field === 'startDate' ? 'true' : undefined} aria-describedby={scheduleError?.field === 'startDate' ? 'schedule-startDate-error' : undefined} onChange={(event) => onStartDateChange(event.target.value)} />{scheduleError?.field === 'startDate' && <small id="schedule-startDate-error" className="field-error" role="alert">{scheduleError.message}</small>}</label>
      <label className={`inline-field ${scheduleError?.field === 'duration' ? 'has-inline-error' : ''}`}>Duração <input type="number" min="1" value={totalDaysDraft} aria-invalid={scheduleError?.field === 'duration' ? 'true' : undefined} aria-describedby={scheduleError?.field === 'duration' ? 'schedule-duration-error' : undefined} onChange={(event) => changeTotalDays(event.target.value)} onBlur={(event) => commitTotalDays(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} /> dias{scheduleError?.field === 'duration' && <small id="schedule-duration-error" className="field-error" role="alert">{scheduleError.message}</small>}</label>
      <label className={`inline-field ${scheduleError?.field === 'endDate' ? 'has-inline-error' : ''}`}>Data final <input type="date" value={tripEnd} aria-invalid={scheduleError?.field === 'endDate' ? 'true' : undefined} aria-describedby={scheduleError?.field === 'endDate' ? 'schedule-endDate-error' : undefined} onChange={(event) => onEndDateChange(event.target.value)} />{scheduleError?.field === 'endDate' && <small id="schedule-endDate-error" className="field-error" role="alert">{scheduleError.message}</small>}</label>
      <div className={`day-balance ${balance < 0 ? 'negative' : ''}`}>{balance > 0 ? `${balance} ${balance === 1 ? 'dia disponível' : 'dias disponíveis'}` : balance === 0 ? 'Distribuição completa' : `${Math.abs(balance)} dias a redistribuir`}</div>
    </div>
    {Number(totalDaysDraft) > 0 && Number(totalDaysDraft) < sumDays && <p className="muted">Data final provisória: confirme a redução redistribuindo os dias ao sair do campo.</p>}
    <div className="allocation-box">
      <div className="allocation-meta"><span>DIAS ALOCADOS POR ETAPA</span><span>{sumDays} de {state.trip.totalDays} dias da viagem</span></div>
      <div className="allocation-bar" aria-label="Distribuição proporcional dos dias">
        {stopDates.map((stop) => {
          const style = countryStyles[stop.country] || countryStyles.it;
          const pct = Math.max(0, allocatedDays(stop) / state.trip.totalDays * 100);
          return <div key={stop.id} className="allocation-segment" title={`${stop.name}: ${stop.days} ${stop.days === 1 ? 'dia' : 'dias'}`} style={{ width: `${pct}%`, backgroundColor: style.color, color: style.ink }}>
            {pct > 8 ? <span>{stop.type === 'flight' ? <Icon name="plane" size={12} /> : <FlagIcon country={stop.country} size={13} />} {stop.days}d</span> : <span className="sr-only">{stop.type === 'flight' ? 'Voo' : stop.name}: {stop.days} dias</span>}
          </div>;
        })}
      </div>
      <div className="legend-row"><span><i className="legend-dot flight-dot" /> Voos / deslocamentos</span><span>Alterar dias ajusta as datas da etapa e move etapas consecutivas.</span></div>
    </div>
    {balance < 0 && <div className="alert warning"><Icon name="info" /> A soma das etapas excede a duração da viagem. Ajuste as etapas para continuar.</div>}
    {dateConflicts.length > 0 && <div className="alert warning conflict-list"><Icon name="info" /><div><strong>Há registros fora das novas datas. Eles foram preservados:</strong><ul>{dateConflicts.map((conflict) => <li key={conflict}>{conflict}</li>)}</ul><span>Edite as datas na área correspondente para resolver cada conflito.</span></div></div>}
    <div className="table-scroll">
      <table className="schedule-table"><thead><tr><th>Etapa</th><th>Datas da etapa</th><th>Tempo relativo</th><th>Dias alocados</th><th className="actions-col">Ações</th></tr></thead>
        <tbody>{stopDates.map((stop, index) => {
          const style = countryStyles[stop.country] || countryStyles.it;
          const parentOf = (item) => stopDates.find((other) => other.id === item.parentStopId);
          const previousStop = stopDates[index - 1];
          const nextStop = stopDates[index + 1];
          const canMoveUp = previousStop?.startDate === stop.startDate && previousStop.type !== 'flight' && stop.type !== 'flight';
          const canMoveDown = nextStop?.startDate === stop.startDate && nextStop.type !== 'flight' && stop.type !== 'flight';
          return <tr key={stop.id}>
            <td><div className="stop-name"><span className={`flag-pill ${stop.type === 'flight' ? 'flight-pill' : ''}`} style={{ backgroundColor: style.color, color: style.ink }}>{stop.type === 'flight' ? <Icon name="plane" size={14} /> : <FlagIcon country={stop.country} size={17} />}</span><div><strong>{stop.name}</strong>{stop.type === 'flight' && stop.segment?.trim() && <small>{stop.segment}</small>}{stop.city !== stop.name && <small>{stop.city}</small>}{stop.type === 'day-trip' && <small>Bate-volta{parentOf(stop) ? ` · dentro de ${parentOf(stop).name}` : ''}</small>}</div></div></td>
            <td>{fmtDate(stop.start)}{stop.type !== 'day-trip' && <>{stop.type === 'flight' ? ' → ' : '–'}{fmtDate(stop.end)}</>}{stop.type !== 'flight' && stop.type !== 'day-trip' && <div>Check-out: {fmtDate(getStopCheckout(stop))}{!stop.checkOut && ' (automático)'}</div>}</td>
            <td>{stop.type === 'flight' ? <span className="muted">—</span> : <div className="bar-track" aria-label={`${stop.days} de ${Math.max(...state.stops.map((item) => item.days))} dias`}><div className="bar-fill" style={{ width: `${Math.max(8, stop.days / Math.max(...state.stops.map((item) => item.days)) * 100)}%`, backgroundColor: style.color }} /></div>}</td>
            <td>{stop.type === 'flight' ? <span className="muted" title="Voo / transporte só tem partida e chegada e não consome dias da viagem">sem dias próprios</span> : stop.type === 'day-trip' ? <span className="muted" title="Bate-volta acontece dentro dos dias de outra etapa e não consome dias da viagem">sem dias próprios</span> : <strong>{stop.days}</strong>}</td>
            <td><div className="row-actions">{stop.type !== 'flight' && <><button className="tiny-btn" aria-label={`Remover um dia de ${stop.name}`} onClick={() => askAllocation(stop, -1)} disabled={stop.days <= 1 || stop.type === 'day-trip'}>−</button><button className="tiny-btn" aria-label={`Adicionar um dia a ${stop.name}`} onClick={() => askAllocation(stop, 1)} disabled={stop.type === 'day-trip'}>+</button></>}<button className="tiny-btn" aria-label={`Mover ${stop.name} para cima`} onClick={() => reorderStop(stop.id, -1)} disabled={!canMoveUp} title={canMoveUp ? undefined : 'Ajuste as datas para mudar a ordem'}>↑</button><button className="tiny-btn" aria-label={`Mover ${stop.name} para baixo`} onClick={() => reorderStop(stop.id, 1)} disabled={!canMoveDown} title={canMoveDown ? undefined : 'Ajuste as datas para mudar a ordem'}>↓</button><button className="tiny-btn" aria-label={`Editar ${stop.name}`} onClick={() => openForm('stop', stop)}><Icon name="edit" size={13} /></button><button className="tiny-btn danger-text" aria-label={`Remover etapa ${stop.name}`} onClick={() => removeStop(stop)}><Icon name="trash" size={13} /></button></div></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    <p className="table-foot">As datas dos destinos incluem início e fim; voos e transportes só têm partida e chegada e não consomem dias da viagem. Ao alterar a alocação, etapas consecutivas posteriores são deslocadas para preservar sua duração e sequência; etapas com intervalo próprio são mantidas. Início move todas as etapas, e duração/data final usam intervalo geral inclusivo.</p>
  </section>;
