import React, { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import IconPicker, { profileIcons } from './IconPicker.jsx';
import { PROFILE_PHOTO_MAX_SIZE } from '../lib/profilePhoto.js';
import { describeSchemaError } from '../lib/schemaError.js';

function ProfileIconForm({ value, onSave, onClose }) {
  const [icon, setIcon] = useState(value?.icon || '');
  const [displayName, setDisplayName] = useState(value?.displayName || '');
  const [photo, setPhoto] = useState(null);
  const [useExistingPhoto, setUseExistingPhoto] = useState(Boolean(value?.photoPath));
  const fileRef = useRef(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try { await onSave({ icon, photo, useExistingPhoto, displayName: displayName.trim() }); onClose(); }
    catch (saveError) { setError(`Não foi possível salvar o perfil: ${describeSchemaError(saveError)}`); }
    finally { setBusy(false); }
  };
  return <form onSubmit={save}>
    <div className="field profile-field">
      <label htmlFor="profile-display-name">Nome de exibição</label>
      <input id="profile-display-name" value={displayName} maxLength={120} onChange={(event) => setDisplayName(event.target.value)} />
    </div>
    <IconPicker label="Escolha seu ícone de perfil" value={photo || useExistingPhoto ? null : icon} onChange={(next) => { setIcon(next); setPhoto(null); setUseExistingPhoto(false); if (fileRef.current) fileRef.current.value = ''; }} options={profileIcons} showPreview={!photo && !useExistingPhoto} />
    <div className="field profile-field">
      <label htmlFor="profile-photo">Ou escolha uma foto (JPEG, PNG ou WebP, até {PROFILE_PHOTO_MAX_SIZE / 1024 / 1024} MiB)</label>
      <div className="profile-photo-control">
        <span className="profile-photo-button"><span aria-hidden="true">Escolher foto</span><input ref={fileRef} id="profile-photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="profile-photo-status" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setPhoto(file); setUseExistingPhoto(false); } }} /></span>
        <span id="profile-photo-status" className="profile-photo-status" aria-live="polite">{photo ? `Foto selecionada: ${photo.name}` : useExistingPhoto ? 'Foto atual selecionada' : 'Nenhum arquivo selecionado'}</span>
      </div>
    </div>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose} disabled={busy}>Cancelar</button><button type="submit" className="button primary" disabled={busy}>{busy ? 'Salvando...' : 'Salvar perfil'}</button></div>
  </form>;
}

export default function ProfileIconDialog({ value, loadError, onRetry, onSave, onClose }) {
  const [busy, setBusy] = useState(false);
  const save = async (choice) => {
    setBusy(true);
    try { await onSave(choice); }
    finally { setBusy(false); }
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => !busy && event.target === event.currentTarget && onClose()}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="profile-icon-title">
      <header className="modal-head"><h2 id="profile-icon-title">Editar perfil</h2><button className="icon-btn" type="button" aria-label="Fechar" onClick={onClose} disabled={busy}><Icon name="close" /></button></header>
      <p className="muted">Seu perfil é visível para pessoas que compartilham suas viagens. Fotos enviadas ficam acessíveis publicamente pelo link, mesmo após trocar o ícone.</p>
      {loadError
        ? <div className="auth-error" role="alert">{loadError} <button type="button" onClick={onRetry}>Tentar novamente</button></div>
        : <ProfileIconForm value={value} onSave={save} onClose={onClose} />}
    </section>
  </div>;
}
