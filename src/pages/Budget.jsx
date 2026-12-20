import React from 'react';
import Icon from '../components/Icon.jsx';
import Empty from '../components/Empty.jsx';
import { currency } from '../lib/format.js';
import { getBudgetTravelerLabel } from '../lib/budgetTravelers.js';
import { getMovementBudgetValue, getMovementTotal, getPreferredMovements } from '../lib/movements.js';

export const getBudgetBrlAmount = (item, field) => {
  const amountField = item.currency === 'BRL' ? field : `${field}Brl`;
  const amount = Number(item[amountField]);
  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
};

export const getBudgetTotals = (items = []) => items.reduce((totals, item) => ({
  planned: totals.planned + getBudgetBrlAmount(item, 'estimated'),
  actual: totals.actual + getBudgetBrlAmount(item, 'actual'),
}), { planned: 0, actual: 0 });

export const renderBudget = ({
  state,
  openForm,
  removeItem,
  travelers = 1,
  budgetMembers = [],
  sharedBudgetTrip = false,
  budgetMemberStatus = 'ready',
}) => {
    const { planned: plannedEntries, actual: actualBase } = getBudgetTotals(state.budgets);
    const preferredLocalMovements = getPreferredMovements(state.localMovements || []);
    const transportCosts = [
      ...(state.transports || []).filter((item) => item.includeInBudget && !item.linkedBudgetId),
      ...preferredLocalMovements.filter((item) => item.includeInBudget && !item.linkedBudgetId),
    ];
    const linkedTransportTotal = transportCosts.reduce((sum, item) =>
      sum + getMovementBudgetValue(item, 'BRL', travelers), 0);
    const plannedBase = plannedEntries + linkedTransportTotal;
    return <section className="panel content-panel">
      <div className="section-top"><div><p className="eyebrow">CUSTOS DA VIAGEM</p><h2>Orçamento em reais</h2><p className="muted">Lance e acompanhe os valores em reais (BRL). Converta valores estrangeiros fora do app.</p></div><button className="button primary" onClick={() => openForm('budget')}><Icon name="plus" /> Adicionar custo</button></div>
      <div className="budget-totals"><div><span>Previsto em reais</span><strong>{currency(plannedBase, 'BRL')}</strong></div><div><span>Realizado em reais</span><strong>{currency(actualBase, 'BRL')}</strong></div><div><span>Saldo em reais (previsto − realizado)</span><strong>{currency(plannedBase - actualBase, 'BRL')}</strong></div></div>
      <div className="alert info-alert"><Icon name="info" /><span>Os totais consideram valores informados em reais. Registros antigos em outra moeda permanecem identificados e fora dos totais até que você informe seu equivalente em reais.</span></div>
      <section className="movement-budget-section">
        <h3 className="subheading">Deslocamentos vinculados ao orçamento</h3>
        <p className="muted">Trajetos preferenciais marcados para inclusão são somados uma vez. Custos em outra moeda só entram após informar o equivalente total em reais no cadastro do deslocamento. Vincule trajetos a uma despesa já cadastrada para evitar duplicidade; o roteiro reutiliza o mesmo registro.</p>
        {transportCosts.length ? <div className="linked-movement-costs">{transportCosts.map((item) => <div key={item.id}>
          <strong>{item.name || `${item.from} → ${item.to}`}</strong>
          <span>{item.city || item.to || item.destination || 'Destino não informado'}</span>
          {item.currency && item.currency !== 'BRL'
            ? <small>{currency(getMovementTotal(item, travelers), item.currency)} na moeda original{Number(item.budgetAmountBrl) > 0 ? ` · incluído: ${currency(item.budgetAmountBrl, 'BRL')}` : ' · fora do total em reais até informar o equivalente'}</small>
            : <small>Incluído no orçamento: {currency(getMovementBudgetValue(item, 'BRL', travelers), 'BRL')}</small>}
        </div>)}</div> : <p className="muted">Nenhum custo de deslocamento foi marcado para inclusão no orçamento.</p>}
      </section>
      {state.budgets.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Descrição</th><th>Destino / categoria</th><th>Viajante</th><th>Previsto (R$)</th><th>Realizado (R$)</th><th>Status</th><th></th></tr></thead><tbody>{state.budgets.map((item) => {
        const legacyCurrency = item.currency && item.currency !== 'BRL' ? item.currency : null;
        const legacyRecord = item.currency !== 'BRL';
        const originalAmount = (value) => legacyCurrency
          ? currency(value, legacyCurrency)
          : item.currency === 'BRL' ? currency(value, 'BRL') : (value || '—');
        const planned = getBudgetBrlAmount(item, 'estimated');
        const actual = getBudgetBrlAmount(item, 'actual');
        return <tr key={item.id}><td><strong>{item.name}</strong>{legacyRecord && <small>{legacyCurrency ? `Registro original em ${legacyCurrency}` : 'Moeda original não informada'}; equivalentes informados fora do app</small>}</td><td>{item.destination || '—'}<small>{item.category || 'Sem categoria'}</small></td><td>{getBudgetTravelerLabel({ item, members: budgetMembers, sharedTrip: sharedBudgetTrip, status: budgetMemberStatus })}</td><td>{planned ? currency(planned, 'BRL') : '—'}{legacyRecord && <small>Original: {originalAmount(item.estimated)}</small>}</td><td>{actual ? currency(actual, 'BRL') : '—'}{legacyRecord && <small>Original: {originalAmount(item.actual)}</small>}</td><td><span className={`badge ${item.status === 'Pago' ? 'good' : 'pending'}`}>{item.status || 'Pendente'}</span></td><td><div className="row-actions"><button className="tiny-btn" aria-label={`Editar ${item.name}`} onClick={() => openForm('budget', item)}><Icon name="edit" size={14} /></button><button className="tiny-btn danger-text" aria-label={`Remover ${item.name}`} onClick={() => removeItem('budgets', item.id)}><Icon name="trash" size={14} /></button></div></td></tr>;
      })}</tbody></table></div> : <Empty icon="wallet" title="Seu orçamento começa aqui" text="Registre custos previstos e realizados por destino, categoria e viajante em reais." />}
    </section>;
  };
