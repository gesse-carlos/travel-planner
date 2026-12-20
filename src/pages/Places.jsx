import React from 'react';
import Icon from '../components/Icon.jsx';
import RecordCard from '../components/RecordCard.jsx';
import Empty from '../components/Empty.jsx';
import { currency, fmtDate } from '../lib/format.js';

export const renderPlaces = ({ state, setState, openForm, removeItem }) => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">IDEIAS SALVAS</p><h2>Lugares e atividades</h2><p className="muted">Atrações, gastronomia, lazer, compras e pontos para fotografar.</p></div><button className="button primary" onClick={() => openForm('activity')}><Icon name="plus" /> Adicionar lugar</button></div>
    <div className="filter-chips"><span className="chip active-chip">{state.activities.length} itens</span><span className="chip">Vincule uma cidade do cronograma</span></div>
    <div className="record-grid">{state.activities.map((item) => <RecordCard key={item.id} item={item} icon="pin" onEdit={() => openForm('activity', item)} onDelete={() => removeItem('activities', item.id)} extra={<button className={`favorite-btn ${item.favorite ? 'favorited' : ''}`} aria-label={item.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'} onClick={() => setState((current) => ({ ...current, activities: current.activities.map((activity) => activity.id === item.id ? { ...activity, favorite: !activity.favorite } : activity) }))}><Icon name="heart" size={17} /></button>}><span>{item.category || 'Atividade'}{item.city ? ` · ${item.city}` : ''}</span>{item.date && <span>{fmtDate(item.date)} {item.time && `às ${item.time}`}</span>}{item.price && <span>{currency(item.price, item.currency)}</span>}{item.address && <span>{item.address}</span>}{item.notes && <p>{item.notes}</p>}{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir link</a>}</RecordCard>)}
      {!state.activities.length && <Empty icon="pin" title="Ainda sem lugares salvos" text="Adicione atrações, restaurantes e ideias para sua viagem." />}
    </div>
  </section>;
