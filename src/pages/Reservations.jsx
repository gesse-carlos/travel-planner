import React from 'react';
import Icon from '../components/Icon.jsx';
import RecordCard from '../components/RecordCard.jsx';
import Empty from '../components/Empty.jsx';
import { currency, fmtDate } from '../lib/format.js';
import { reservationFormConfig } from '../lib/recordForms.js';

export { reservationFormConfig };

export const createReservationActions = ({ openForm, removeItem }) => ({
  add: () => openForm('reservation'),
  edit: (item) => openForm('reservation', item),
  remove: (id) => removeItem('reservations', id),
});

export const renderReservations = ({ state, actions }) => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">CONFIRMAÇÕES</p><h2>Reservas</h2><p className="muted">Passagens, ingressos e confirmações relacionadas aos destinos.</p></div><button className="button primary" onClick={actions.add}><Icon name="plus" /> Adicionar reserva</button></div>
    {state.reservations.length ? <div className="record-grid">{state.reservations.map((item) => <RecordCard key={item.id} item={item} icon="ticket" onEdit={() => actions.edit(item)} onDelete={() => actions.remove(item.id)}><span>{item.type || 'Reserva'}{item.destination && ` · ${item.destination}`}</span><span>{fmtDate(item.date)}{item.endDate && ` – ${fmtDate(item.endDate)}`}</span>{item.price && <span>{currency(item.price, item.currency)}</span>}<span className={`badge ${item.status === 'Reservado' ? 'good' : 'pending'}`}>{item.status || 'A decidir'}</span>{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir comprovante / link</a>}{item.notes && <p>{item.notes}</p>}</RecordCard>)}</div> : <Empty icon="ticket" title="Nenhuma reserva cadastrada" text="Hospedagens são gerenciadas na área de estadias; passagens e ingressos ficam aqui." />}
    <h3 className="subheading">Trechos de transporte</h3><p className="muted">Reservas de transporte permanecem vinculadas aos trechos registrados.</p><div className="destination-chips">{state.transports.map((item) => <span className="destination-chip" key={item.id}>{item.from} → {item.to}<small>{item.status || 'Não confirmado'}</small></span>)}{!state.transports.length && <span className="muted">Nenhum trecho associado ainda.</span>}</div>
  </section>;
