import React from 'react';
import Icon from '../components/Icon.jsx';
import Empty from '../components/Empty.jsx';
import { currency } from '../lib/format.js';

export const renderBudget = ({ state, updateTrip, openForm, removeItem }) => {
    const actualBase = state.budgets.reduce((sum, item) => {
      const amount = Number(item.actual) || 0;
      if (!amount) return sum;
      if (item.currency === 'BRL' || !item.currency) return sum + amount;
      return Number(item.exchangeRate) > 0 && item.exchangeCurrency === state.trip.budgetCurrency ? sum + amount * Number(item.exchangeRate) : sum;
    }, 0);
    const plannedBase = state.budgets.reduce((sum, item) => {
      const amount = Number(item.estimated) || 0;
      if (!amount) return sum;
      if (item.currency === 'BRL' || !item.currency) return sum + amount;
      return Number(item.exchangeRate) > 0 && item.exchangeCurrency === state.trip.budgetCurrency ? sum + amount * Number(item.exchangeRate) : sum;
    }, 0);
    return <section className="panel content-panel">
      <div className="section-top"><div><p className="eyebrow">CUSTOS DA VIAGEM</p><h2>Orçamento</h2><p className="muted">Valores na moeda original; conversão só quando você informar a taxa.</p><label className="budget-currency">Moeda de referência <select value={state.trip.budgetCurrency} onChange={(event) => updateTrip({ budgetCurrency: event.target.value })}>{['BRL', 'EUR', 'GBP', 'CHF', 'USD'].map((value) => <option key={value}>{value}</option>)}</select></label></div><button className="button primary" onClick={() => openForm('budget')}><Icon name="plus" /> Adicionar custo</button></div>
      <div className="budget-totals"><div><span>Previsto convertido para {state.trip.budgetCurrency}</span><strong>{currency(plannedBase, state.trip.budgetCurrency)}</strong></div><div><span>Realizado convertido para {state.trip.budgetCurrency}</span><strong>{currency(actualBase, state.trip.budgetCurrency)}</strong></div><div><span>Saldo (previsto − realizado)</span><strong>{currency(plannedBase - actualBase, state.trip.budgetCurrency)}</strong></div></div>
      <div className="alert info-alert"><Icon name="info" /><span>Não há cotação em tempo real configurada. Itens em moeda estrangeira sem taxa manual são excluídos dos totais convertidos e permanecem visíveis na moeda original.</span></div>
      {state.budgets.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Descrição</th><th>Destino / categoria</th><th>Viajante</th><th>Previsto</th><th>Realizado</th><th>Status</th><th></th></tr></thead><tbody>{state.budgets.map((item) => <tr key={item.id}><td><strong>{item.name}</strong>{item.exchangeRate && item.currency !== state.trip.budgetCurrency && <small>Taxa informada: 1 {item.currency} = {item.exchangeRate} {item.exchangeCurrency || '—'}</small>}</td><td>{item.destination || '—'}<small>{item.category || 'Sem categoria'}</small></td><td>{item.traveler || 'Compartilhado'}</td><td>{currency(item.estimated, item.currency)}</td><td>{currency(item.actual, item.currency)}</td><td><span className={`badge ${item.status === 'Pago' ? 'good' : 'pending'}`}>{item.status || 'Pendente'}</span></td><td><div className="row-actions"><button className="tiny-btn" aria-label={`Editar ${item.name}`} onClick={() => openForm('budget', item)}><Icon name="edit" size={14} /></button><button className="tiny-btn danger-text" aria-label={`Remover ${item.name}`} onClick={() => removeItem('budgets', item.id)}><Icon name="trash" size={14} /></button></div></td></tr>)}</tbody></table></div> : <Empty icon="wallet" title="Seu orçamento começa aqui" text="Registre custos previstos e realizados por destino, categoria e viajante." />}
    </section>;
  };
