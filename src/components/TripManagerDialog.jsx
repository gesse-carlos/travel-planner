import React, { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { ChosenIcon, tripIcons } from './IconPicker.jsx';
import { useConfirm } from './ConfirmDialog.jsx';
import { stableStringify } from '../lib/format.js';

function TripManagerDialog({ trips, activeTripId, userId, inviteToken, blockedReason, tripIconError, onClose, onSelectTrip, onCreate, onAcceptInvite, onDeleteTrip }) {
  const [name, setName] = useState('Minha viagem');
  const [importLocal, setImportLocal] = useState(false);
  const [token, setToken] = useState(inviteToken || '');
  const [busy, setBusy] = useState(false);
  const [deletingTripId, setDeletingTripId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');
  const confirm = useConfirm();
  const latestDelete = useRef(onDeleteTrip);
  latestDelete.current = onDeleteTrip;
  const latestTrips = useRef(trips);
  latestTrips.current = trips;

  const createTrip = async (event) => {
    event.preventDefault();
    setBusy(true);
    setActionError('');
    let completed = false;
    try {
      await onCreate(name, importLocal);
      completed = true;
    } catch (error) { setActionError(error.message || 'Não foi possível criar a viagem.'); }
    finally { if (!completed) setBusy(false); }
  };
  const acceptInvite = async (event) => {
    event.preventDefault();
    setBusy(true);
    setActionError('');
    setMessage('');
    let completed = false;
    try {
      await onAcceptInvite(token);
      completed = true;
    } catch (error) { setActionError(error.message || 'Não foi possível aceitar o convite.'); }
    finally { if (!completed) setBusy(false); }
  };
  const selectTrip = (tripId) => {
    setActionError('');
    const error = onSelectTrip(tripId);
    if (error) setActionError(error);
  };
  const deleteTrip = async (trip) => {
    const confirmed = await confirm({ title: 'Excluir viagem', confirmLabel: 'Excluir', message: `Excluir permanentemente "${trip.name}"? Todos os dados, membros e convites serão removidos. Esta ação não pode ser desfeita.` });
    if (!confirmed) return;
    if (stableStringify(latestTrips.current.find((item) => item.id === trip.id)) !== stableStringify(trip)) {
      setActionError('A viagem mudou. Revise antes de excluir.');
      return;
    }
    setDeletingTripId(trip.id);
    setActionError('');
    setMessage('');
    let activeTripDeleted = false;
    try {
      activeTripDeleted = await latestDelete.current(trip.id);
      if (!activeTripDeleted) setMessage(`A viagem “${trip.name}” foi excluída.`);
    } catch (error) {
      setActionError(error.message || 'Não foi possível excluir a viagem.');
    } finally { if (!activeTripDeleted) setDeletingTripId(null); }
  };

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal trip-manager-modal" role="dialog" aria-modal="true" aria-labelledby="trip-manager-title">
      <header className="modal-head"><div><p className="eyebrow">CONTA COMPARTILHADA</p><h2 id="trip-manager-title">Minhas viagens</h2></div><button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></header>
      <p className="muted">Trocar de viagem não remove seu acesso nem altera os dados. Só o proprietário pode excluir uma viagem.</p>
      {tripIconError && <p className="auth-error" role="status">{tripIconError}</p>}
      {blockedReason && <div className="alert warning trip-manager-warning" role="status"><Icon name="info" /><span>{blockedReason} Troca, criação e aceite de convite aguardam a sincronização; apagar outra viagem não altera esta edição.</span></div>}
      <div className="managed-trips" aria-label="Viagens às quais sua conta tem acesso">
        {trips.length ? trips.map((trip) => {
          const isActive = trip.id === activeTripId;
          const isOwner = trip.owner_id === userId;
          return <article className={`managed-trip ${isActive ? 'managed-trip-active' : ''}`} key={trip.id}>
            <ChosenIcon value={{ icon: trip.state?.trip?.icon, photoUrl: trip.iconUrl }} options={tripIcons} fallback={trip.name.slice(0, 1).toUpperCase()} className="trip-avatar" />
            <div className="managed-trip-info"><strong>{trip.name}</strong><small>{isOwner ? 'Proprietário' : 'Membro'}{isActive ? ' · aberta' : ''}</small></div>
            <div className="managed-trip-actions">
              <button className="button secondary" type="button" disabled={busy || Boolean(deletingTripId) || isActive} onClick={() => selectTrip(trip.id)}>{isActive ? 'Aberta' : 'Abrir'}</button>
              {isOwner && <button className="button secondary danger-button" type="button" disabled={busy || Boolean(deletingTripId)} onClick={() => deleteTrip(trip)}>{deletingTripId === trip.id ? 'Excluindo...' : 'Excluir'}</button>}
            </div>
          </article>;
        }) : <p className="empty-managed-trips">Sua conta ainda não tem viagens compartilhadas.</p>}
      </div>
      <div className="trip-manager-forms">
        <form className="auth-form" onSubmit={acceptInvite}>
          <p className="eyebrow">ENTRAR EM UMA VIAGEM</p>
          <label className="field"><span>Token do convite</span><input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Cole o token ou abra o link recebido" required /></label>
          <button className="button secondary auth-submit" type="submit" disabled={busy || Boolean(deletingTripId)}>{busy ? 'Aceitando...' : 'Aceitar convite'}</button>
        </form>
        <form className="auth-form" onSubmit={createTrip}>
          <p className="eyebrow">CRIAR OUTRA VIAGEM</p>
          <label className="field"><span>Nome da viagem</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required /></label>
          <label className="import-choice"><input type="checkbox" checked={importLocal} onChange={(event) => setImportLocal(event.target.checked)} /><span><strong>Importar minha cópia local</strong><small>Importa apenas os dados locais deste navegador para a nova viagem.</small></span></label>
          <button className="button primary auth-submit" type="submit" disabled={busy || Boolean(deletingTripId)}>{busy ? 'Criando...' : 'Criar viagem compartilhada'}</button>
        </form>
      </div>
      {(actionError || message) && <p className={actionError ? 'auth-error' : 'auth-message'} role={actionError ? 'alert' : 'status'}>{actionError || message}</p>}
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>Fechar</button></div>
    </section>
  </div>;
}

export default TripManagerDialog;
