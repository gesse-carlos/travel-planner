import React from 'react';
import Icon from './Icon.jsx';

function Stat({ label, value, icon, sub }) {
  return <article className="panel stat-card"><div className="stat-icon"><Icon name={icon} /></div><div><span className="muted">{label}</span><strong>{value}</strong><small>{sub}</small></div></article>;
}

export default Stat;
