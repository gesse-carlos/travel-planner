import React from 'react';
import Icon from '../components/Icon.jsx';
import RecordCard from '../components/RecordCard.jsx';
import Empty from '../components/Empty.jsx';
import { currency, fmtDate } from '../lib/format.js';
import DirectionsDetails from '../components/DirectionsDetails.jsx';
import { getActivityLocation, getStayLocation, getSuggestedStay } from '../lib/movements.js';

export const renderPlaces = ({ state, setState, openForm, removeItem, travelers = 1 }) => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">IDEIAS SALVAS</p><h2>Lugares e atividades</h2><p className="muted">Atrações, gastronomia, lazer, compras e pontos para fotografar.</p></div><button className="button primary" onClick={() => openForm('activity')}><Icon name="plus" /> Adicionar lugar</button></div>
    <div className="filter-chips"><span className="chip active-chip">{state.activities.length} itens</span><span className="chip">Vincule uma cidade do cronograma</span></div>
    <div className="record-grid">{state.activities.map((item) => {
      const suggestedStay = getSuggestedStay(state.stays, item);
      const origin = item.departureFrom || getStayLocation(suggestedStay);
      const destination = getActivityLocation(item);
      return <RecordCard key={item.id} item={item} icon="pin" onEdit={() => openForm('activity', item)} onDelete={() => removeItem('activities', item.id)} extra={<button className={`favorite-btn ${item.favorite ? 'favorited' : ''}`} aria-label={item.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'} onClick={() => setState((current) => ({ ...current, activities: current.activities.map((activity) => activity.id === item.id ? { ...activity, favorite: !activity.favorite } : activity) }))}><Icon name="heart" size={17} /></button>}><span>{item.category || 'Atividade'}{item.city ? ` · ${item.city}` : ''}</span>{item.date && <span>{fmtDate(item.date)} {item.time && `às ${item.time}`}</span>}{item.price && <span>{currency(item.price, item.currency)}</span>}{item.address && <span>{item.address}</span>}{item.notes && <p>{item.notes}</p>}{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir link</a>}
        <DirectionsDetails movements={state.localMovements} from={origin} to={destination} travelers={travelers} onPlan={() => openForm('localMovement', null, {
          from: origin,
          to: destination,
          category: 'Hospedagem → atividade',
          city: item.city || suggestedStay?.city || '',
          country: item.country || suggestedStay?.country || '',
          date: item.date || '',
          includeInBudget: true,
          preferred: true,
        })} />
      </RecordCard>;
    })}
      {!state.activities.length && <Empty icon="pin" title="Ainda sem lugares salvos" text="Adicione atrações, restaurantes e ideias para sua viagem." />}
    </div>
  </section>;
