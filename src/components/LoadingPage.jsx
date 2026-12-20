import React from 'react';

function LoadingPage({ message, error, onRetry, onSignOut }) {
  return <main className="auth-page"><section className="auth-card"><div className="brand auth-brand"><div className="brand-mark">r</div><div><strong>rota</strong><small>PLANEJADOR DE VIAGENS</small></div></div><p className="eyebrow">SUPABASE</p><h1>{message}</h1>{error && <p className="auth-error" role="alert">{error}</p>}{onRetry && <button className="button primary auth-submit" onClick={onRetry}>Tentar novamente</button>}{onSignOut && <button className="auth-switch" onClick={onSignOut}>Sair da conta</button>}</section></main>;
}

export default LoadingPage;
