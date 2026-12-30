import React, { useState } from 'react';
import { resetLocalTrip } from '../trip/storage/localTripStorage.js';
import { downloadJson } from '../trip/storage/downloadJson.js';
import { useConfirm } from './ConfirmDialog.jsx';

export default function LocalTripRecovery({ localTrip, onRetry, onLogin, onReplace, kind = 'local' }) {
  const confirm = useConfirm();
  const [error, setError] = useState('');
  const invalid = localTrip.status === 'invalid';
  const conflict = localTrip.status === 'conflict';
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
    <h1>{conflict ? 'Conflito na cópia local' : shared ? 'Não foi possível abrir a viagem compartilhada' : 'Não foi possível abrir a viagem local'}</h1>
    <p role="alert">{conflict
      ? (localTrip.message || 'Outra aba alterou esta cópia local. Escolha qual conteúdo deseja preservar antes de continuar.')
      : invalid
      ? (localTrip.message || (shared
        ? 'A viagem contém registros inválidos. O conteúdo original foi preservado.'
        : 'A cópia local está danificada. O conteúdo original foi preservado.'))
      : 'O navegador bloqueou a leitura. Verifique as permissões de armazenamento e tente novamente.'}</p>
    {conflict && localTrip.previousRaw != null && <button className="button secondary auth-submit" onClick={() => downloadJson(localTrip.previousRaw, 'viagem-local-lida.json')}>Baixar cópia lida</button>}
    {conflict && localTrip.currentRaw != null && <button className="button secondary auth-submit" onClick={() => downloadJson(localTrip.currentRaw, 'viagem-local-atual.json')}>Baixar cópia atual</button>}
    {conflict && localTrip.draft != null && <button className="button primary auth-submit" onClick={() => downloadJson(localTrip.draft, 'viagem-local-rascunho.json')}>Baixar meu rascunho</button>}
    {invalid && <button className="button primary auth-submit" onClick={() => downloadJson(localTrip.raw, shared ? 'viagem-compartilhada-original.json' : 'viagem-original.json')}>Baixar conteúdo original</button>}
    <button className="button secondary auth-submit" onClick={onRetry}>{conflict ? 'Usar cópia atual' : 'Tentar novamente'}</button>
    {conflict && localTrip.draft != null && onReplace && <button className="auth-switch" onClick={onReplace}>Usar meu rascunho</button>}
    {invalid && !shared && <button className="auth-switch" onClick={restart}>Reiniciar viagem local</button>}
    {error && <p role="alert">{error}</p>}
    {onLogin && <button className="auth-switch" onClick={onLogin}>Entrar na conta</button>}
  </section></main>;
}
