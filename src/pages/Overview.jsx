import React from 'react';
import Icon from '../components/Icon.jsx';
import FlagIcon from '../components/FlagIcon.jsx';
import Stat from '../components/Stat.jsx';
import { countryStyles, getCountryCode, getStayCountry } from '../data/countries.js';
import { currency, fmtDate, newId } from '../lib/format.js';
import { getDashboardStaySummaries } from '../lib/dashboard.js';

export const renderOverview = ({ state, setState, tripEnd, destinationStops, setPage, sumDays, stopDates, totalPlanned, totalSpend, openForm, pendingPrep, pendingBookings, cloudReady }) => {
    const upcoming = [
      ...state.activities.filter((item) => item.date && item.date >= state.trip.startDate && item.date <= tripEnd).map((item) => ({ ...item, kind: 'Atividade', icon: 'pin' })),
      ...state.reservations.filter((item) => item.date && item.date >= state.trip.startDate && item.date <= tripEnd).map((item) => ({ ...item, kind: item.type || 'Reserva', icon: 'ticket' })),
      ...state.transports.filter((item) => item.date && item.date >= state.trip.startDate && item.date <= tripEnd).map((item) => ({ ...item, name: `${item.from} → ${item.to}`, kind: item.mode || 'Transporte', icon: 'train' })),
    ].sort((first, second) => first.date.localeCompare(second.date) || (first.time || '').localeCompare(second.time || '')).slice(0, 5);
    return <div className="overview-page">
    <section className="hero">
      <div className="hero-copy"><p className="eyebrow hero-eyebrow"><span className="compass-mark">✧</span> SEU PLANEJADOR DE VIAGENS</p><div className="hero-title-line"><h1>{state.trip.name}</h1><button className="hero-edit" onClick={() => openForm('trip', state.trip)}><Icon name="edit" size={14} /> Editar viagem</button></div>
        <div className="hero-meta"><span><Icon name="calendar" size={16} /> {fmtDate(state.trip.startDate, { day: '2-digit', month: 'short', year: 'numeric' })} – {fmtDate(tripEnd, { day: '2-digit', month: 'short', year: 'numeric' })}</span><span className="status-pill">Em planejamento</span><span className="traveler-count"><Icon name="users" size={14} /> {state.trip.travelers.length} viajantes</span></div></div>
      <div className="hero-summary"><p className="eyebrow">ROTA DA VIAGEM</p><p className="route-line">{destinationStops.map((stop) => stop.city || stop.name).join(' → ')}</p><div className="hero-stats"><div><strong>{state.trip.totalDays}</strong><span>dias</span></div><div><strong>{new Set(destinationStops.map((stop) => stop.country)).size}</strong><span>países</span></div><div><strong>{destinationStops.length}</strong><span>paradas</span></div></div></div>
    </section>
    <div className="overview-grid">
      <div className="main-column">
        <section className="panel dashboard-schedule"><div className="section-top"><div><h2>Cronograma de destinos</h2><p className="muted">Sua viagem, etapa por etapa.</p></div><button className="text-button" onClick={() => setPage('schedule')}>Editar cronograma <Icon name="arrow" size={15} /></button></div>
          <div className="allocation-box compact"><div className="allocation-meta"><span>DIAS POR ETAPA</span><span>{sumDays} dias atribuídos</span></div><div className="allocation-bar">{stopDates.map((stop) => { const style = countryStyles[stop.country] || countryStyles.it; return <div key={stop.id} className="allocation-segment" style={{ width: `${stop.days / Math.max(sumDays, 1) * 100}%`, backgroundColor: style.color, color: style.ink }} title={`${stop.name} — ${stop.days} dias`}>{stop.days / Math.max(sumDays, 1) * 100 > 8 && <span>{stop.type === 'flight' ? <Icon name="plane" size={11} /> : <FlagIcon country={stop.country} size={13} />} · {stop.days}</span>}</div>; })}</div></div>
          <div className="mini-stops">{stopDates.map((stop) => <div className="mini-stop" key={stop.id}><span className="mini-flag" style={{ backgroundColor: (countryStyles[stop.country] || countryStyles.it).color }}>{stop.type === 'flight' ? <Icon name="plane" size={13} /> : <FlagIcon country={stop.country} size={15} />}</span><div><strong>{stop.name}</strong><small>{fmtDate(stop.start)}{stop.type === 'flight' ? ' → ' : ' – '}{fmtDate(stop.end)}</small></div><b>{stop.days}d</b></div>)}</div>
        </section>
        <div className="stat-grid"><Stat label="Orçamento previsto" value={currency(totalPlanned, state.trip.budgetCurrency)} icon="wallet" sub={state.budgets.length ? 'Conversão apenas com taxa manual' : 'Adicione seus custos'} /><Stat label="Gastos registrados" value={currency(totalSpend, state.trip.budgetCurrency)} icon="ticket" sub={state.budgets.length ? 'Valores originais preservados' : 'Sem gastos lançados'} /><Stat label="Saldo disponível" value={currency(totalPlanned - totalSpend, state.trip.budgetCurrency)} icon="wallet" sub="Previsto menos realizado" /></div>
      </div>
      <aside className="panel dashboard-aside"><div className="section-top"><div><h2>Hospedagens</h2><p className="muted">Acompanhe suas estadias.</p></div><button className="small-primary" onClick={() => openForm('stay')}><Icon name="plus" size={14} /> Adicionar</button></div>
        {getDashboardStaySummaries(destinationStops.filter((stop) => stop.type !== 'day-trip'), state.stays).map((summary) => {
          const stay = summary.stay;
          const destination = summary.destination;
          const country = stay ? getStayCountry(stay, destinationStops) : getCountryCode(destination?.country);
          return <div className="stay-summary" key={summary.id}><span className="soft-icon">{country ? <FlagIcon country={country} size={18} /> : <Icon name="pin" size={17} />}</span><div><strong>{stay?.name || destination?.city || destination?.name}</strong><small>{stay ? `${fmtDate(stay.checkIn)} – ${fmtDate(stay.checkOut)}` : 'Adicione datas e detalhes'}</small></div><span className={`badge ${stay?.status === 'Reservado' ? 'good' : 'pending'}`}>{stay?.status || 'A reservar'}</span></div>;
        })}
        <div className="info-note"><Icon name="info" size={16} /><span>Hospedagens são comparadas ao período de cada destino. Conflitos não removem seus registros.</span></div>
      </aside>
    </div>
    <div className="shortcut-grid">{[
      ['itinerary', 'calendar', 'Roteiro diário', `${state.trip.totalDays} dias`, 'Organize passeios e refeições por data.'],
      ['transport', 'train', 'Transportes', `${state.transports.length} trechos`, 'Registre rotas, reservas e horários.'],
      ['budget', 'wallet', 'Orçamento', state.budgets.length ? currency(totalSpend, 'BRL') : 'Planeje seus gastos', 'Registre custos previstos e realizados.'],
      ['places', 'pin', 'Lugares e atividades', `${state.activities.length} ideias salvas`, 'Guarde atrações, restaurantes e notas.'],
    ].map(([target, icon, title, value, sub]) => <button className="shortcut-card" key={target} onClick={() => setPage(target)}><div className="shortcut-head"><span className="soft-icon"><Icon name={icon} /></span><strong>{title}</strong><Icon name="arrow" size={16} /></div><b>{value}</b><small>{sub}</small></button>)}</div>
    <section className="panel upcoming-panel"><div className="section-top"><div><p className="eyebrow">AGENDA DA VIAGEM</p><h2>Próximas atividades e reservas</h2><p className="muted">Itens organizados pela data informada.</p></div><button className="text-button" onClick={() => setPage('itinerary')}>Abrir roteiro <Icon name="arrow" size={15} /></button></div>{upcoming.length ? <div className="upcoming-list">{upcoming.map((item) => <div className="upcoming-row" key={`${item.kind}-${item.id}`}><span className="soft-icon"><Icon name={item.icon} size={16} /></span><div><strong>{item.name}</strong><small>{item.kind}{item.city ? ` · ${item.city}` : ''}{item.time ? ` · ${item.time}` : ''}</small></div><time>{fmtDate(item.date)}</time></div>)}</div> : <p className="upcoming-empty">Nenhuma atividade, reserva ou trecho com data cadastrada.</p>}</section>
    <section className="next-steps"><div><p className="eyebrow">PRÓXIMOS PASSOS</p><h2>Pequenos passos, uma grande viagem.</h2><p className="muted">{pendingPrep} tarefas pré-viagem e {pendingBookings} reservas pendentes.</p></div><button className="button secondary" onClick={() => setPage(pendingPrep ? 'checklists' : 'reservations')}>{pendingPrep ? 'Ver checklist' : 'Ver reservas'} <Icon name="arrow" size={16} /></button></section>
    <section className="panel comments-panel"><div><p className="eyebrow">ANOTAÇÕES DO GRUPO</p><h2>Comentários de planejamento</h2><p className="muted">{cloudReady ? 'Comentários incluídos na viagem compartilhada.' : 'Comentários salvos neste dispositivo; conecte uma viagem compartilhada para colaborar.'}</p></div><form onSubmit={(event) => { event.preventDefault(); const text = event.currentTarget.elements.comment.value.trim(); if (!text) return; setState((current) => ({ ...current, comments: [...current.comments, { id: newId(), text, createdAt: new Date().toISOString() }] })); event.currentTarget.reset(); }}><label className="sr-only" htmlFor="comment">Escrever comentário</label><textarea id="comment" name="comment" rows="2" placeholder="Anote uma ideia ou decisão para o grupo..." /><button className="button secondary" type="submit">Adicionar nota</button></form>{state.comments.map((comment) => <div className="comment-row" key={comment.id}><span className="profile-avatar">V</span><div><strong>Viajante</strong><small>{fmtDate(comment.createdAt.slice(0, 10), { day: '2-digit', month: 'short', year: 'numeric' })}</small><p>{comment.text}</p></div><button className="icon-btn danger-text" aria-label="Remover comentário" onClick={() => setState((current) => ({ ...current, comments: current.comments.filter((item) => item.id !== comment.id) }))}><Icon name="trash" size={15} /></button></div>)}</section>
  </div>;
  };
