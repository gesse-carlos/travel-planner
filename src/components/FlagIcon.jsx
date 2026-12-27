import React, { useId } from 'react';
import { countryNames, countryFlags } from '../data/countries.js';

function FlagIcon({ country, size = 16 }) {
  const clip = useId().replace(/:/g, '');
  const countryCode = String(country || '').trim().toLowerCase();
  const flagCode = countryCode === 'gb' ? 'uk' : countryCode;
  const common = { width: size, height: size * 0.67, viewBox: '0 0 60 40', role: 'img', 'aria-label': `Bandeira de ${countryNames[countryCode] || 'destino'}` };
  const flags = {
    be: <><rect width="20" height="40" fill="#000" /><rect x="20" width="20" height="40" fill="#FDDA24" /><rect x="40" width="20" height="40" fill="#EF3340" /></>,
    fr: <><rect width="20" height="40" fill="#263e89" /><rect x="20" width="20" height="40" fill="#fff" /><rect x="40" width="20" height="40" fill="#e33d49" /></>,
    nl: <><rect width="60" height="13.34" fill="#d94248" /><rect y="13.33" width="60" height="13.34" fill="#fff" /><rect y="26.66" width="60" height="13.34" fill="#244c91" /></>,
    ch: <><rect width="60" height="40" fill="#d93642" /><path d="M25 8h10v9h9v8h-9v9H25v-9h-9v-8h9z" fill="#fff" /></>,
    it: <><rect width="20" height="40" fill="#198b61" /><rect x="20" width="20" height="40" fill="#fff" /><rect x="40" width="20" height="40" fill="#df4350" /></>,
    uk: <><rect width="60" height="40" fill="#23406f" /><path d="M0 0l60 40M60 0 0 40" stroke="#fff" strokeWidth="9" /><path d="M0 0l60 40M60 0 0 40" stroke="#d9414a" strokeWidth="4" /><path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="13" /><path d="M30 0v40M0 20h60" stroke="#d9414a" strokeWidth="6" /></>,
  };
  if (!flags[flagCode] && countryFlags[countryCode]) {
    return <span className="flag-graphic" role="img" aria-label={`Bandeira de ${countryNames[countryCode] || 'destino'}`} style={{ fontSize: size * 0.9, lineHeight: 1 }}>{countryFlags[countryCode]}</span>;
  }
  return <svg {...common} className="flag-graphic" focusable="false"><defs><clipPath id={clip}><rect width="60" height="40" rx="5" /></clipPath></defs><g clipPath={`url(#${clip})`}>{flags[flagCode] || flags.it}</g></svg>;
}

export default FlagIcon;
