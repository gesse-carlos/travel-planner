import React from 'react';
import Icon from '../components/Icon.jsx';
import RecordCard from '../components/RecordCard.jsx';
import Empty from '../components/Empty.jsx';
import { currency, fmtDate } from '../lib/format.js';

export const renderTransport = ({ state, openForm, removeItem }) => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">DESLOCAMENTOS</p><h2>Transportes e rotas</h2><p className="muted">Registre trechos manualmente; sem estimativas de distância ou tarifa inventadas.</p></div><button className="button primary" onClick={() => openForm('transport')}><Icon name="plus" /> Adicionar trecho</button></div>
    <div className="alert info-alert"><Icon name="info" /><span>Mapas e cálculo automático de rotas exigem serviço e dados externos. Nenhum serviço de mapas está configurado. Custos/termos de hospedagem de servidores e atribuição OpenStreetMap precisam ser avaliados antes de integrar.</span></div>
    <div className="map-placeholder"><span className="map-icon"><Icon name="pin" size={24} /></span><strong>Mapa não configurado</strong><p>Adicione endereços e trechos manualmente. Distâncias, tempo e tarifas só aparecerão quando você informar dados confiáveis.</p></div>
    {state.transports.length ? <div className="record-grid">{state.transports.map((item) => <RecordCard key={item.id} item={item} icon="train" onEdit={() => openForm('transport', item)} onDelete={() => removeItem('transports', item.id)}><div className="route-pair"><strong>{item.from}</strong><Icon name="arrow" size={15} /><strong>{item.to}</strong></div><span>{item.mode || 'Meio não informado'} · {fmtDate(item.date)} {item.time}</span><span className={`badge ${item.status === 'Confirmado' ? 'good' : 'pending'}`}>{item.status || 'Não confirmado'}</span>{item.distance && <span>{item.distance} km informados · {item.duration || 'duração não informada'}</span>}{item.price && <span>{currency(item.price, item.currency)}</span>}{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir reserva</a>}{item.notes && <p>{item.notes}</p>}</RecordCard>)}</div> : <Empty icon="train" title="Nenhum trecho registrado" text="Guarde origem, destino, horário, meio de transporte e estado da reserva." />}
  </section>;
