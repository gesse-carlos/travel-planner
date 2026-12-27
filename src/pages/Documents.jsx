import React from 'react';
import Icon from '../components/Icon.jsx';
import RecordCard from '../components/RecordCard.jsx';
import Empty from '../components/Empty.jsx';
import { documentFormConfig } from '../lib/recordForms.js';

export { documentFormConfig };

export const createDocumentActions = ({ openForm, removeItem }) => ({
  add: () => openForm('document'),
  edit: (item) => openForm('document', item),
  remove: (id) => removeItem('documents', id),
});

export const renderDocuments = ({ state, actions }) => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">ARQUIVOS E INFORMAÇÕES</p><h2>Documentos e notas</h2><p className="muted">Guarde links úteis, confirmações, seguro e contatos de emergência.</p></div><button className="button primary" onClick={actions.add}><Icon name="plus" /> Adicionar nota</button></div>
    <div className="alert info-alert"><Icon name="info" /><span>Adicione apenas links de arquivos que você controla. Não inclua senhas, credenciais ou números completos de cartão. O app não faz upload de arquivos.</span></div>
    {state.documents.length ? <div className="record-grid">{state.documents.map((item) => <RecordCard key={item.id} item={item} icon="file" onEdit={() => actions.edit(item)} onDelete={() => actions.remove(item.id)}><span>{item.type || 'Nota'}{item.related && ` · ${item.related}`}</span>{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir link</a>}{item.notes && <p>{item.notes}</p>}</RecordCard>)}</div> : <Empty icon="file" title="Nenhum documento ou nota" text="Inclua referências úteis sem armazenar dados sensíveis." />}
  </section>;
