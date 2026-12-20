# Orçamento e reservas — critérios de aceite

<!-- criteria-area: orcamento-reservas -->
<!-- criteria-scope: src/pages/Budget.jsx, src/pages/Reservations.jsx -->

## Critérios

### Orçamento e reservas

Itens de orçamento guardam valores previstos e realizados em moeda original, categoria, destino, viajante, status e observações. A moeda de referência pode ser escolhida. Conversão só ocorre quando há taxa manual compatível com a moeda de referência; não há cotação cambial automática. Custos de deslocamentos preferenciais podem entrar no total previsto, ser vinculados a uma despesa existente para não duplicar o valor, e continuam na moeda local quando não houver conversão manual. Reservas guardam tipo, destino/atividade, datas, valor, moeda, status, link e notas. Trechos de transporte aparecem como registros associados na área de reservas, sem criar uma reserva automática.

- **AC-ORCAMENTO-01 — Totais e conversão:** exibir os valores originais e só incluir valor estrangeiro no total convertido quando houver taxa informada para a moeda de referência; mostrar previsto, realizado e saldo. **Automatizado:** `src/App.test.jsx`.
- **AC-ORCAMENTO-05 — Custos de deslocamento:** somar ao previsto os custos preferenciais marcados para inclusão, calcular total por viajante com a quantidade de viajantes e excluir trajetos vinculados a uma despesa já cadastrada; câmbio continua manual. **Automatizado:** `src/App.test.jsx`; `src/lib/movements.test.js`.
- **AC-RESERVA-01 — Cadastro de reserva:** uma reserva cadastrada é listada com status e campos manuais; trechos de transporte continuam na sua área de origem. **Automatizado:** `src/App.test.jsx`.

## Matriz de rastreabilidade

| Crit?rio | Teste automatizado |
|---|---|
| AC-ORCAMENTO-01, AC-ORCAMENTO-05, AC-RESERVA-01 | `src/App.test.jsx` |
| AC-ORCAMENTO-05 | `src/lib/movements.test.js` |
