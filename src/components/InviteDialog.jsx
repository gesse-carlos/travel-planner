import React, { useState } from 'react';
import Dialog, { DialogActions, DialogError } from '../shared/ui/Dialog.jsx';
import Icon from './Icon.jsx';
import { supabase } from '../lib/supabase.js';

function InviteDialog({ tripId, onClose }) {
  const [email, setEmail] = useState('');
  const [inviteUrl, setInviteUrl] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const createInvite = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    setInviteUrl('');
    try {
      const { data, error: inviteError } = await supabase.rpc('create_trip_invite', { p_trip_id: tripId, p_email: email.trim() });
      if (inviteError) throw inviteError;
      const url = new URL(window.location.href);
      url.searchParams.set('invite', data.token);
      url.hash = '';
      setInviteUrl(url.toString());
      setExpiresAt(new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(data.expires_at)));
      try {
        await navigator.clipboard.writeText(url.toString());
        setMessage('Link criado e copiado. Envie-o à pessoa convidada; o link expira em 7 dias e só pode ser usado uma vez.');
      } catch {
        setMessage('Link criado. Copie-o manualmente e envie à pessoa convidada; o link expira em 7 dias e só pode ser usado uma vez.');
      }
    } catch (inviteError) {
      setError(inviteError.message || 'Não foi possível criar o convite.');
    } finally { setBusy(false); }
  };

  return <Dialog titleId="invite-title" title="Convidar para a viagem" eyebrow="COLABORAÇÃO" className="invite-modal" onClose={onClose}>
      <p className="muted">O convite fica vinculado ao email informado. A pessoa precisa criar uma conta, confirmar o email e abrir este link para entrar.</p>
      <form className="auth-form" onSubmit={createInvite}>
        <label className="field"><span>Email da pessoa convidada</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Criando link...' : 'Criar convite'}</button>
      </form>
      <DialogError>{error && <><Icon name="info" size={16} /> {error}</>}</DialogError>
      {message && <p className="auth-message" role="status">{message}</p>}
      {inviteUrl && <label className="field invite-link-field"><span>Link do convite · expira {expiresAt}</span><textarea rows={3} readOnly value={inviteUrl} onFocus={(event) => event.target.select()} /></label>}
      <DialogActions onClose={onClose} />
  </Dialog>;
}

export default InviteDialog;
