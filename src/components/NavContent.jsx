import React from 'react';
import Icon from './Icon.jsx';
import { navItems } from '../data/navigation.js';

function NavContent({ page, onSelect }) {
  return <nav className="nav-list" aria-label="Áreas da viagem">
    {navItems.map((item) => <button key={item.id} className={`nav-link ${page === item.id ? 'active' : ''}`} aria-current={page === item.id ? 'page' : undefined} onClick={() => onSelect(item.id)}><Icon name={item.icon} size={17} /><span>{item.label}</span></button>)}
  </nav>;
}

export default NavContent;
