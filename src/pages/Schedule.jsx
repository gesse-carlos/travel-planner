import React, { useState } from 'react';
import Dialog from '../shared/ui/Dialog.jsx';
import Icon from '../components/Icon.jsx';
import FlagIcon from '../components/FlagIcon.jsx';
import { countryStyles } from '../data/countries.js';
import { fmtDate } from '../lib/format.js';
import { allocatedDays, getStopCheckout, stopNights } from '../lib/stops.js';

const isDestination = (stop) => stop.type !== 'flight' && stop.type !== 'day-trip';

function ScheduleActionSheet({ stop, context, onClose, onEdit, onAddDayTrip, onMove, onRemove }) {
  const run = (action) => { onClose(); action?.(); };
  return <Dialog titleId="schedule-actions-title" title={`Ações: ${stop.name}`} eyebrow="ETAPA DO CRONOGRAMA" className="schedule-action-sheet" backdropClassName="schedule-action-backdrop" onClose={onClose}>
    <p className="muted">Escolha uma ação para esta etapa.</p>
    <div className="schedule-action-list">
      <button type="button" className="button secondary" onClick={() => run(onEdit)}>Editar etapa</button>
      {isDestination(stop) && <button type="button" className="button secondary" onClick={() => run(onAddDayTrip)}>Adicionar bate-volta já vinculado</button>}
      {context.canMoveUp && <button type="button" className="button secondary" onClick={() => run(() => onMove(-1))}>Mover para cima</button>}
      {context.canMoveDown && <button type="button" className="button secondary" onClick={() => run(() => onMove(1))}>Mover para baixo</button>}
      <button type="button" className="button secondary danger-button" onClick={() => run(onRemove)}>Excluir etapa</button>
      <button type="button" className="button secondary" onClick={onClose}>Cancelar</button>
    </div>
  </Dialog>;
}

function ScheduleMobileList({ stopDates, askAllocation, onOpenActions, nightModel }) {
  return <div className="schedule-mobile" aria-label="Etapas do cronograma no celular">
    {stopDates.map((stop) => {
      const style = countryStyles[stop.country] || countryStyles.it;
      const parent = stopDates.find((candidate) => candidate.id === stop.parentStopId);
      const nights = stopNights(stop);
      return <article className="schedule-mobile-card" key={stop.id}>
        <div className="schedule-mobile-top">
          <div className="stop-name">
            <span className={`flag-pill ${stop.type === 'flight' ? 'flight-pill' : ''}`} style={{ backgroundColor: style.color, color: style.ink }}>{stop.type === 'flight' ? <Icon name="plane" size={14} /> : <FlagIcon country={stop.country} size={17} />}</span>
            <div><strong>{stop.name}</strong>{stop.type === 'flight' && stop.segment?.trim() && <small>{stop.segment}</small>}{stop.city !== stop.name && <small>{stop.city}</small>}{stop.type === 'day-trip' && <small>Bate-volta{parent ? ` · dentro de ${parent.name}` : ''}</small>}</div>
          </div>
          <button type="button" className="tiny-btn schedule-action-trigger" aria-label={`Ações da etapa ${stop.name}`} onClick={() => onOpenActions(stop)} aria-haspopup="dialog">⋮</button>
        </div>
        <div className="schedule-mobile-dates">{stop.type === 'flight' ? `${fmtDate(stop.start)} → ${fmtDate(stop.end)}` : stop.type === 'day-trip' ? fmtDate(stop.start) : <><span>{fmtDate(stop.start)} → {fmtDate(getStopCheckout(stop))}</span><small>{nights} {nights === 1 ? 'diária' : 'diárias'}</small></>}</div>
        {isDestination(stop) && <div className="schedule-mobile-night-controls"><button type="button" className="tiny-btn" aria-label={`Remover um ${nightModel ? 'pernoite' : 'dia'} de ${stop.name}`} onClick={() => askAllocation(stop, -1)} disabled={nights <= 1}>−</button><span>{nights} {nights === 1 ? (nightModel ? 'diária' : 'dia') : (nightModel ? 'diárias' : 'dias')}</span><button type="button" className="tiny-btn" aria-label={`Adicionar um ${nightModel ? 'pernoite' : 'dia'} a ${stop.name}`} onClick={() => askAllocation(stop, 1)}>+</button></div>}
      </article>;
    })}
  </div>;
}

function ScheduleContent({ state, totalDaysDraft, changeTotalDays, commitTotalDays, tripEnd, onEndDateChange, onStartDateChange, scheduleError, balance, sumDays, tripNights, nightModel, stopDates, dateConflicts, addStop, addDayTrip, askAllocation, reorderStop, openForm, removeStop, coverage }) {
  const [actionStop, setActionStop] = useState(null);
  const getContext = (stop) => {
    const index = stopDates.findIndex((candidate) => candidate.id === stop.id);
    const previous = stopDates[index - 1];
    const next = stopDates[index + 1];
    return {
      canMoveUp: Boolean(previous && previous.startDate === stop.startDate && previous.type !== 'flight' && stop.type !== 'flight'),
      canMoveDown: Boolean(next && next.startDate === stop.startDate && next.type !== 'flight' && stop.type !== 'flight'),
    };
  };
  const units = nightModel ? 'noites' : 'dias';
  const unitLabel = (value) => `${value} ${value === 1 ? (nightModel ? 'noite' : 'dia') : units}`;
  const maxNights = Math.max(1, ...stopDates.map((stop) => stopNights(stop)));
  return <section className="panel schedule-panel">
    <div className="section-top"><div><p className="eyebrow">ITINERÁRIO DA VIAGEM</p><h2>Cronograma de destinos</h2><p className="muted">Defina o check-in e o check-out de cada etapa; a lista segue a data inicial.</p></div><button className="button secondary" onClick={() => addStop()}><Icon name="plus" size={16} /> Adicionar etapa</button></div>
    <div className="trip-settings">
      <label className={`inline-field ${scheduleError?.field === 'startDate' ? 'has-inline-error' : ''}`}>Início <input type="date" value={state.trip.startDate} aria-invalid={scheduleError?.field === 'startDate' ? 'true' : undefined} aria-describedby={scheduleError?.field === 'startDate' ? 'schedule-startDate-error' : undefined} onChange={(event) => onStartDateChange(event.target.value)} />{scheduleError?.field === 'startDate' && <small id="schedule-startDate-error" className="field-error" role="alert">{scheduleError.message}</small>}</label>
      <label className={`inline-field ${scheduleError?.field === 'duration' ? 'has-inline-error' : ''}`}>Duração <input type="number" min="1" value={totalDaysDraft} aria-invalid={scheduleError?.field === 'duration' ? 'true' : undefined} aria-describedby={scheduleError?.field === 'duration' ? 'schedule-duration-error' : undefined} onChange={(event) => changeTotalDays(event.target.value)} onBlur={(event) => commitTotalDays(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} /> dias{scheduleError?.field === 'duration' && <small id="schedule-duration-error" className="field-error" role="alert">{scheduleError.message}</small>}</label>
      <label className={`inline-field ${scheduleError?.field === 'endDate' ? 'has-inline-error' : ''}`}>Data final <input type="date" value={tripEnd} aria-invalid={scheduleError?.field === 'endDate' ? 'true' : undefined} aria-describedby={scheduleError?.field === 'endDate' ? 'schedule-endDate-error' : undefined} onChange={(event) => onEndDateChange(event.target.value)} />{scheduleError?.field === 'endDate' && <small id="schedule-endDate-error" className="field-error" role="alert">{scheduleError.message}</small>}</label>
      <div className={`day-balance ${balance < 0 ? 'negative' : ''}`}>{balance > 0 ? `${balance} ${balance === 1 ? (nightModel ? 'noite disponível' : 'dia disponível') : `${units} disponíveis`}` : balance === 0 ? 'Distribuição completa' : `${Math.abs(balance)} ${units} a redistribuir`}</div>
    </div>
    {nightModel && <p className="schedule-duration-summary"><strong>{state.trip.totalDays} dias · {tripNights} noites</strong></p>}
    {Number(totalDaysDraft) > 0 && Number(totalDaysDraft) < sumDays && <p className="muted">Data final provisória: confirme a redução redistribuindo as noites ao sair do campo.</p>}
    <div className="allocation-box">
      <div className="allocation-meta"><span>{nightModel ? 'NOITES ALOCADAS POR ETAPA' : 'DIAS ALOCADOS POR ETAPA'}</span><span>{sumDays} de {nightModel ? tripNights : state.trip.totalDays} {units} alocados</span></div>
      <div className="allocation-bar" aria-label="Distribuição proporcional das noites">{stopDates.map((stop) => { const style = countryStyles[stop.country] || countryStyles.it; const value = allocatedDays(stop); const pct = Math.max(0, value / Math.max(1, nightModel ? tripNights : state.trip.totalDays) * 100); return <div key={stop.id} className="allocation-segment" title={`${stop.name}: ${unitLabel(value)}`} style={{ width: `${pct}%`, backgroundColor: style.color, color: style.ink }}>{pct > 8 ? <span>{stop.type === 'flight' ? <Icon name="plane" size={12} /> : <FlagIcon country={stop.country} size={13} />} {value}</span> : <span className="sr-only">{stop.type === 'flight' ? 'Voo' : stop.name}: {unitLabel(value)}</span>}</div>; })}</div>
      <div className="legend-row"><span><i className="legend-dot flight-dot" /> Voos / deslocamentos</span><span>{nightModel ? 'A noite do check-out fica disponível para a próxima etapa.' : 'Alterar dias ajusta as datas da etapa e move etapas consecutivas.'}</span></div>
    </div>
    {nightModel && coverage?.overlaps?.length > 0 && <div className="alert warning"><Icon name="info" /> Há noites sobrepostas em {coverage.overlaps.map((item) => fmtDate(item.date)).join(', ')}. Revise a distribuição antes de confirmar.</div>}
    {nightModel && coverage?.gaps?.length > 0 && <div className="alert warning"><Icon name="info" /> Há {coverage.gaps.length} {coverage.gaps.length === 1 ? 'noite sem etapa' : 'noites sem etapa'} no cronograma; elas permanecem disponíveis.</div>}
    {balance < 0 && <div className="alert warning"><Icon name="info" /> A soma das etapas excede a duração disponível. Ajuste as etapas para continuar.</div>}
    {dateConflicts.length > 0 && <div className="alert warning conflict-list"><Icon name="info" /><div><strong>Há registros fora das novas datas. Eles foram preservados:</strong><ul>{dateConflicts.map((conflict) => <li key={conflict}>{conflict}</li>)}</ul><span>Edite as datas na área correspondente para resolver cada conflito.</span></div></div>}
    <div className="table-scroll schedule-table-desktop"><table className="schedule-table"><thead><tr><th>Etapa</th><th>Check-in / check-out</th><th>Tempo relativo</th><th>{nightModel ? 'Diárias' : 'Dias alocados'}</th><th className="actions-col">Ações</th></tr></thead><tbody>{stopDates.map((stop) => { const style = countryStyles[stop.country] || countryStyles.it; const parentOf = stopDates.find((other) => other.id === stop.parentStopId); const context = getContext(stop); const value = stopNights(stop); return <tr key={stop.id}><td><div className="stop-name"><span className={`flag-pill ${stop.type === 'flight' ? 'flight-pill' : ''}`} style={{ backgroundColor: style.color, color: style.ink }}>{stop.type === 'flight' ? <Icon name="plane" size={14} /> : <FlagIcon country={stop.country} size={17} />}</span><div><strong>{stop.name}</strong>{stop.type === 'flight' && stop.segment?.trim() && <small>{stop.segment}</small>}{stop.city !== stop.name && <small>{stop.city}</small>}{stop.type === 'day-trip' && <small>Bate-volta{parentOf ? ` · dentro de ${parentOf.name}` : ''}</small>}</div></div></td><td>{stop.type === 'day-trip' ? fmtDate(stop.start) : <>{fmtDate(stop.start)} → {fmtDate(stop.type === 'flight' ? stop.end : getStopCheckout(stop))}{isDestination(stop) && !stop.checkOut && <div>(check-out automático)</div>}</>}</td><td>{stop.type === 'flight' || stop.type === 'day-trip' ? <span className="muted">—</span> : <div className="bar-track" aria-label={`${value} ${units}`}><div className="bar-fill" style={{ width: `${Math.max(8, value / maxNights * 100)}%`, backgroundColor: style.color }} /></div>}</td><td>{stop.type === 'flight' || stop.type === 'day-trip' ? <span className="muted" title={`${stop.type === 'flight' ? 'Voo / transporte' : 'Bate-volta'} não tem diárias próprias`}>sem diárias próprias</span> : <strong>{value}</strong>}</td><td><div className="row-actions">{isDestination(stop) && <><button className="tiny-btn" aria-label={`Remover uma diária de ${stop.name}`} onClick={() => askAllocation(stop, -1)} disabled={value <= 1}>−</button><button className="tiny-btn" aria-label={`Adicionar uma diária a ${stop.name}`} onClick={() => askAllocation(stop, 1)}>+</button></>}<button className="tiny-btn" aria-label={`Mover ${stop.name} para cima`} onClick={() => reorderStop(stop.id, -1)} disabled={!context.canMoveUp} title={context.canMoveUp ? undefined : 'Ajuste as datas para mudar a ordem'}>↑</button><button className="tiny-btn" aria-label={`Mover ${stop.name} para baixo`} onClick={() => reorderStop(stop.id, 1)} disabled={!context.canMoveDown} title={context.canMoveDown ? undefined : 'Ajuste as datas para mudar a ordem'}>↓</button><button className="tiny-btn" aria-label={`Editar ${stop.name}`} onClick={() => openForm('stop', stop)}><Icon name="edit" size={13} /></button><button className="tiny-btn danger-text" aria-label={`Remover etapa ${stop.name}`} onClick={() => removeStop(stop)}><Icon name="trash" size={13} /></button></div></td></tr>; })}</tbody></table></div>
    <ScheduleMobileList stopDates={stopDates} askAllocation={askAllocation} onOpenActions={setActionStop} nightModel={nightModel} />
    <p className="table-foot">Destinos usam check-in e check-out; suas diárias são a diferença entre as datas. O dia de troca continua disponível para atividades, reservas e deslocamentos. Voos e bate-voltas não consomem diárias próprias. Dados legados sem check-out permanecem intactos até uma edição.</p>
    {actionStop && <ScheduleActionSheet stop={actionStop} context={getContext(actionStop)} onClose={() => setActionStop(null)} onEdit={() => openForm('stop', actionStop)} onAddDayTrip={() => addDayTrip(actionStop)} onMove={(direction) => reorderStop(actionStop.id, direction)} onRemove={() => removeStop(actionStop)} />}
  </section>;
}

export const renderSchedule = (props) => <ScheduleContent {...props} coverage={props.coverage || props.state?.schedule?.coverage} />;
