import React, { useState } from 'react';
import Dialog, { DialogActions } from '../shared/ui/Dialog.jsx';
import Icon from './Icon.jsx';
import FlagIcon from './FlagIcon.jsx';
import { fmtDate } from '../lib/format.js';
import { allocatedDays, getMaxAllocatedDays } from '../lib/stops.js';

function AllocationModal({ allocation, stops, desiredEnd, onClose, onApply }) {
  const [transfers, setTransfers] = useState({});
  const [error, setError] = useState('');
  const [applying, setApplying] = useState(false);
  const eligible = stops.filter((stop) => stop.id !== allocation.stopId && allocatedDays(stop) > 0 && stop.days > 1);
  const title = allocation.mode === 'date' ? 'Ajustar etapas para a nova data' : allocation.mode === 'add' ? 'Redistribuir dias para a nova etapa' : 'Realocar um dia';
  const required = allocation.mode === 'date' ? allocation.delta : allocation.required ?? allocation.amount;
  const selectedTotal = Object.values(transfers).reduce((sum, value) => sum + (Number(value) || 0), 0);
  const capacity = eligible.reduce((sum, stop) => sum + stop.days - 1, 0);
  const invalidRange = allocation.pending && allocation.pending.type !== 'flight' && allocation.pending.days > getMaxAllocatedDays(allocation.pending.startDate, allocation.pending.endDate);
  const apply = async () => {
    if (applying) return;
    setApplying(true);
    setError('');
    try {
      await onApply(transfers);
    } catch (applyError) {
      setError(applyError.message || 'Não foi possível aplicar a distribuição.');
    } finally {
      setApplying(false);
    }
  };
  return <Dialog titleId="allocation-title" title={title} eyebrow="CONFIRME A DISTRIBUIÇÃO" className="allocation-modal" onClose={onClose} busy={applying}>
      <p className="muted">{allocation.mode === 'date' ? `A nova data final (${fmtDate(desiredEnd, { day: '2-digit', month: 'long', year: 'numeric' })}) exige liberar ${required} dia(s). Escolha de quais etapas retirar dias; seus outros dados serão preservados.` : `Não há saldo livre suficiente. Escolha explicitamente de quais etapas retirar ${required} dia(s).`}</p>
      {allocation.mode === 'add' && <div className="transfer-target">Nova etapa: <strong>{allocation.pending.name}</strong> · {allocation.pending.days} dias</div>}
      {invalidRange && <p className="alert warning">A alocação não pode exceder os dias visíveis entre as datas da etapa. Cancele para corrigir as datas.</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div className="donor-list">{eligible.map((stop) => <label className={`donor-option ${Number(transfers[stop.id]) ? 'donor-selected' : ''}`} key={stop.id}><span>{stop.type === 'flight' ? <Icon name="plane" size={14} /> : <FlagIcon country={stop.country} size={16} />}</span><strong>{stop.name}</strong><small>{stop.days} → {stop.days - (Number(transfers[stop.id]) || 0)} dias</small><input type="number" aria-label={`Dias a retirar de ${stop.name}`} min="0" max={stop.days - 1} value={transfers[stop.id] || 0} onChange={(event) => setTransfers((current) => ({ ...current, [stop.id]: Math.min(stop.days - 1, Math.max(0, Number(event.target.value) || 0)) }))} /></label>)}</div>
      {capacity < required ? <p className="alert warning">As etapas não têm dias suficientes para esta alteração sem ficarem abaixo de um dia.</p> : <p className={`transfer-total ${selectedTotal === required ? 'transfer-valid' : ''}`}>Selecionados: {selectedTotal} de {required} dias</p>}
      <DialogActions onClose={onClose} busy={applying}><button className="button primary" disabled={applying || selectedTotal !== required || capacity < required || invalidRange} onClick={apply}>{applying ? 'Aplicando...' : 'Confirmar realocação'}</button></DialogActions>
  </Dialog>;
}

export default AllocationModal;
