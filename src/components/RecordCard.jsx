import React from 'react';
import Icon from './Icon.jsx';

function RecordCard({ item, icon, iconContent, onEdit, onDelete, extra, children }) {
  return <article className="record-card"><div className="record-card-top"><span className="record-icon">{iconContent || <Icon name={icon} />}</span><div className="record-title"><h3>{item.name}</h3>{item.priority && <small>Prioridade {item.priority.toLowerCase()}</small>}</div><div className="record-tools">{extra}<button className="icon-btn" data-action-tooltip="Editar" aria-label={`Editar ${item.name}`} onClick={onEdit}><Icon name="edit" size={16} /></button><button className="icon-btn danger-text" data-action-tooltip="Remover" aria-label={`Remover ${item.name}`} onClick={onDelete}><Icon name="trash" size={16} /></button></div></div><div className="record-content">{children}</div></article>;
}

export default RecordCard;
