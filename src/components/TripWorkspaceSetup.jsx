import React, { useState } from 'react';

function TripWorkspaceSetup({ email, localState, inviteToken, error, onCreate, onAcceptInvite, onRetry, onSignOut }) {
  const [name, setName] = useState('Minha viagem');
  const [importLocal, setImportLocal] = useState(false);
  const [token, setToken] = useState(inviteToken || '');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');

  const createTrip = async (event) => {
    event.preventDefault();
    setBusy(true);
    setActionError('');
    try { await onCreate(name, importLocal); }
    catch (createError) { setActionError(createError.message || 'Não foi possível criar a viagem.'); }
    finally { setBusy(false); }
  };
  const accept = async (event) => {
    event.preventDefault();
    setBusy(true);
    setActionError('');
    setMessage('');
    try {
      await onAcceptInvite(token);
      setMessage('Convite aceito. Abrindo a viagem compartilhada...');
    } catch (inviteError) {
      setActionError(inviteError.message || 'Não foi possível aceitar o convite.');
    } finally { setBusy(false); }
  };

  return <main className="auth-page"><section className="auth-card workspace-setup">
    <div className="brand auth-brand"><img className="brand-mark" src="/rota-mark.svg" alt="" /><div><strong>rota</strong><small>PLANEJADOR DE VIAGENS</small></div></div>
    <p className="eyebrow">CONTA CONECTADA</p><h1>Configure sua viagem compartilhada</h1>
    <p className="muted">Conectado como <strong>{email}</strong>. Crie uma viagem ou aceite um convite para acessar o mesmo cronograma em tempo real.</p>
    {inviteToken && <div className="auth-message">Encontramos um convite neste link. Entre com o email convidado e confirme sua conta para aceitá-lo.</div>}
    <form className="auth-form" onSubmit={accept}>
      <label className="field"><span>Token do convite</span><input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Cole o token ou abra o link recebido" required /></label>
      <button className="button secondary auth-submit" type="submit" disabled={busy}>Aceitar convite</button>
    </form>
    <div className="setup-divider"><span>ou crie uma nova viagem</span></div>
    <form className="auth-form" onSubmit={createTrip}>
      <label className="field"><span>Nome da viagem</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required /></label>
      <label className="import-choice"><input type="checkbox" checked={importLocal} onChange={(event) => setImportLocal(event.target.checked)} /><span><strong>Importar minha cópia local</strong><small>Importa os dados atuais deste navegador, incluindo os dados demonstrativos, para a nova viagem compartilhada.</small></span></label>
      <button className="button primary auth-submit" type="submit" disabled={busy}>{busy ? 'Criando...' : 'Criar viagem compartilhada'}</button>
    </form>
    {(actionError || error) && <p className="auth-error" role="alert">{actionError || error}</p>}
    {message && <p className="auth-message" role="status">{message}</p>}
    {error && <button className="auth-switch" onClick={onRetry}>Tentar carregar de novo</button>}
    <button className="auth-switch" onClick={onSignOut}>Sair da conta</button>
  </section></main>;
}

export default TripWorkspaceSetup;
