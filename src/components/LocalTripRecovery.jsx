import React, { useState } from 'react';
import { resetLocalTrip } from '../trip/storage/localTripStorage.js';
import { downloadJson } from '../trip/storage/downloadJson.js';
import { useConfirm } from './ConfirmDialog.jsx';

export default function LocalTripRecovery({ localTrip, onRetry, onLogin, kind = 'local' }) {
  const confirm = useConfirm();
  const [error, setError] = useState('');
  const invalid = localTrip.status === 'invalid';
  const shared = kind === 'shared';

  const restart = async () => {
    if (!await confirm({
      title: 'Reiniciar viagem local?',
      message: 'A demonstração substituirá a cópia local. Baixe o conteúdo original antes de continuar.',
      confirmLabel: 'Reiniciar',
    })) return;
    try {
      resetLocalTrip(localTrip.raw);
      onRetry();
    } catch (failure) {
      setError(failure.message || 'Não foi possível reiniciar a viagem local.');
    }
  };

  return <main className="auth-page"><section className="auth-card">
    <h1>{shared ? 'Não foi possível abrir a viagem compartilhada' : 'Não foi possível abrir a viagem local'}</h1>
    <p role="alert">{invalid
      ? (localTrip.message || (shared
        ? 'A viagem contém registros inválidos. O conteúdo original foi preservado.'
        : 'A cópia local está danificada. O conteúdo original foi preservado.'))
      : 'O navegador bloqueou a leitura. Verifique as permissões de armazenamento e tente novamente.'}</p>
    {invalid && <button className="button primary auth-submit" onClick={() => downloadJson(localTrip.raw, shared ? 'viagem-compartilhada-original.json' : 'viagem-original.json')}>Baixar conteúdo original</button>}
    <button className="button secondary auth-submit" onClick={onRetry}>Tentar novamente</button>
    {invalid && !shared && <button className="auth-switch" onClick={restart}>Reiniciar viagem local</button>}
    {error && <p role="alert">{error}</p>}
    {onLogin && <button className="auth-switch" onClick={onLogin}>Entrar na conta</button>}
  </section></main>;
}
