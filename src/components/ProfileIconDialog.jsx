import React, { useState } from 'react';
import Icon from './Icon.jsx';
import IconPicker, { profileIcons } from './IconPicker.jsx';

export default function ProfileIconDialog({ value, onSave, onClose }) {
  const [icon, setIcon] = useState(value || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try { await onSave(icon); onClose(); }
    catch (saveError) { setError(`Não foi possível salvar o ícone: ${saveError.message}`); }
    finally { setBusy(false); }
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="profile-icon-title">
      <header className="modal-head"><h2 id="profile-icon-title">Ícone do perfil</h2><button className="icon-btn" type="button" aria-label="Fechar" onClick={onClose}><Icon name="close" /></button></header>
      <p className="muted">Este ícone pertence à sua conta e é visível para pessoas que compartilham suas viagens.</p>
      <form onSubmit={save}>
        <IconPicker label="Escolha seu ícone de perfil" value={icon} onChange={setIcon} options={profileIcons} />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose} disabled={busy}>Cancelar</button><button type="submit" className="button primary" disabled={busy}>{busy ? 'Salvando...' : 'Salvar ícone'}</button></div>
      </form>
    </section>
  </div>;
}
