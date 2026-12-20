import React from 'react';
import Icon from '../components/Icon.jsx';
import RecordCard from '../components/RecordCard.jsx';
import Empty from '../components/Empty.jsx';

export const renderDocuments = ({ state, openForm, removeItem }) => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">ARQUIVOS E INFORMAÇÕES</p><h2>Documentos e notas</h2><p className="muted">Guarde links úteis, confirmações, seguro e contatos de emergência.</p></div><button className="button primary" onClick={() => openForm('document')}><Icon name="plus" /> Adicionar nota</button></div>
    <div className="alert info-alert"><Icon name="info" /><span>Adicione apenas links de arquivos que você controla. Não inclua senhas, credenciais ou números completos de cartão. O app não faz upload de arquivos.</span></div>
    {state.documents.length ? <div className="record-grid">{state.documents.map((item) => <RecordCard key={item.id} item={item} icon="file" onEdit={() => openForm('document', item)} onDelete={() => removeItem('documents', item.id)}><span>{item.type || 'Nota'}{item.related && ` · ${item.related}`}</span>{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir link</a>}{item.notes && <p>{item.notes}</p>}</RecordCard>)}</div> : <Empty icon="file" title="Nenhum documento ou nota" text="Inclua referências úteis sem armazenar dados sensíveis." />}
  </section>;
