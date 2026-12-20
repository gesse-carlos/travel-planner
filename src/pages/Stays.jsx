import React from 'react';
import Icon from '../components/Icon.jsx';
import FlagIcon from '../components/FlagIcon.jsx';
import RecordCard from '../components/RecordCard.jsx';
import Empty from '../components/Empty.jsx';
import { getCountryCode, getStayCountry } from '../data/countries.js';
import { currency, fmtDate } from '../lib/format.js';
import { findStayStop, stayFitsStop } from '../lib/stayDates.js';
import { getStopCheckout } from '../lib/stops.js';
import DirectionsDetails from '../components/DirectionsDetails.jsx';

export const renderStays = ({ state, stopDates, dateConflicts, openForm, removeItem, updateStayDates, destinationStops, travelers = 1 }) => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">ESTADIAS</p><h2>Hospedagens</h2><p className="muted">Compare opções e acompanhe datas, diárias e status.</p></div><button className="button primary" onClick={() => openForm('stay')}><Icon name="plus" /> Adicionar hospedagem</button></div>
    <div className="alert info-alert"><Icon name="info" /><span>As datas de check-in e check-out são comparadas com o cronograma. Ajustes no cronograma não alteram hospedagens automaticamente.</span></div>
    {dateConflicts.length > 0 && <div className="alert warning conflict-list"><Icon name="info" /><div><strong>Conflitos detectados; nenhum dado foi alterado.</strong><ul>{dateConflicts.map((conflict) => <li key={conflict}>{conflict}</li>)}</ul></div></div>}
    {state.stays.length ? <div className="record-grid">{state.stays.map((item) => {
      const stop = findStayStop(stopDates, item);
      const country = getStayCountry(item, destinationStops);
      const mismatch = stop && item.checkIn && item.checkOut && !stayFitsStop(item, stop);
      return <RecordCard key={item.id} item={item} icon="pin" iconContent={country && <FlagIcon country={country} size={18} />} onEdit={() => openForm('stay', item)} onDelete={() => removeItem('stays', item.id)}><span>{item.city}{item.country ? ` · ${item.country}` : ''}</span><span>{fmtDate(item.checkIn)} – {fmtDate(item.checkOut)}{item.nights ? ` · ${item.nights} diárias` : ''}</span><span>{item.price ? currency(item.price, item.currency) : 'Valor não informado'}</span><span className={`badge ${item.status === 'Reservado' ? 'good' : 'pending'}`}>{item.status || 'A decidir'}</span>{mismatch && <button className="inline-action" onClick={() => updateStayDates(item, stop)}>Usar período do destino · {fmtDate(stop.start)}–{fmtDate(getStopCheckout(stop))}</button>}{item.address && <span>{item.address}</span>}{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir opção / reserva</a>}{item.notes && <p>{item.notes}</p>}
        <DirectionsDetails movements={state.localMovements} to={item.address || item.name || item.city} travelers={travelers} onEdit={(movement) => openForm('localMovement', movement)} onPlan={() => openForm('localMovement', null, {
          from: '',
          to: item.address || item.name || item.city,
          category: 'Personalizado',
          city: item.city || '',
          country: item.country || '',
          date: item.checkIn || '',
          includeInBudget: true,
          preferred: true,
        })} />
      </RecordCard>;
    })}</div> : <Empty icon="bed" title="Nenhuma hospedagem cadastrada" text="Cadastre opções de hotel ou aluguel e relacione-as às datas do destino." />}
    <h3 className="subheading">Destinos da viagem</h3><div className="destination-chips">{destinationStops.filter((stop) => stop.type !== 'day-trip').map((stop) => {
      const country = getCountryCode(stop.country);
      return <span className="destination-chip" key={stop.id}>{country ? <FlagIcon country={country} size={15} /> : <Icon name="pin" size={15} />}{stop.city || stop.name}<small>{fmtDate(stop.start)} – {fmtDate(stop.end)} · Check-out {fmtDate(getStopCheckout(stop))}</small></span>;
    })}</div>
  </section>;
