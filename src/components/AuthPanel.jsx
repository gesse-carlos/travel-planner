import React, { useState } from 'react';

export default function AuthPanel({ supabase, inviteToken, onGuest }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.href },
        });
        if (authError) throw authError;
        if (!data.session) {
          setMessage('Conta criada. Confirme seu email para entrar e, se recebeu um convite, abra novamente o link depois da confirmação.');
        } else {
          setMessage('Conta criada e conectada.');
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
      }
    } catch (authError) {
      setError(authError.message || 'Não foi possível autenticar. Verifique os dados e tente novamente.');
    } finally {
      setBusy(false);
    }
  };

  return <main className="auth-page">
    <section className="auth-card">
      <div className="brand auth-brand"><img className="brand-mark" src="/rota-mark.svg" alt="" /><div><strong>rota</strong><small>PLANEJADOR DE VIAGENS</small></div></div>
      <p className="eyebrow">PLANEJAMENTO COMPARTILHADO</p>
      <h1>{mode === 'login' ? 'Entre na sua conta' : 'Crie sua conta'}</h1>
      <p className="muted">Use seu email para acessar e editar a mesma viagem com outra pessoa.</p>
      {inviteToken && <div className="auth-message">Convite detectado. Entre ou crie uma conta com o email para o qual o link foi enviado.</div>}
      <form className="auth-form" onSubmit={submit}>
        <label className="field"><span>Email</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label className="field"><span>Senha</span><input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /><small>Mínimo de 8 caracteres.</small></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {message && <p className="auth-message" role="status">{message}</p>}
        <button className="button primary auth-submit" type="submit" disabled={busy}>{busy ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar conta'}</button>
      </form>
      <button className="auth-switch" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setMessage(''); }}>
        {mode === 'login' ? 'Ainda não tem conta? Criar conta' : 'Já tem conta? Entrar'}
      </button>
      <button className="auth-guest" onClick={onGuest}>Continuar sem conta, somente neste dispositivo</button>
      <p className="auth-footnote">A senha é gerenciada pelo Supabase Auth; a aplicação não a armazena.</p>
    </section>
  </main>;
}
