import React from 'react';
import Icon from './Icon.jsx';

function Empty({ icon, title, text }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name={icon} size={22} /></span><strong>{title}</strong><p>{text}</p></div>;
}

export default Empty;
