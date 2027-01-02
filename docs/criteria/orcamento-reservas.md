# Orçamento e reservas — critérios de aceite

<!-- criteria-area: orcamento-reservas -->
<!-- criteria-scope: src/pages/Budget.jsx, src/pages/Reservations.jsx, src/App.jsx, src/components/FormModal.jsx, src/lib/recordForms.js, src/lib/budget.js, src/lib/budgetTravelers.js, src/assets/styles.css -->

## Critérios

### Orçamento e reservas

Itens novos de orçamento guardam valores previstos e realizados em reais (BRL), categoria, destino, viajante, status e observações; a página não converte moedas. Registros antigos em moeda estrangeira preservam valores e taxas e só entram nos totais após o usuário informar, em campos separados, os equivalentes em reais calculados fora do app. Custos de deslocamentos preferenciais entram no total previsto quando estão em reais ou têm um equivalente total em reais informado, e trajetos vinculados a uma despesa existente não duplicam o valor. Reservas guardam tipo, destino/atividade, datas, valor, moeda, status, link e notas. Trechos de transporte aparecem como registros associados na área de reservas, sem criar uma reserva automática.

- **AC-ORCAMENTO-01 — Totais em reais:** criar, editar, listar e somar valores previstos e realizados em BRL; mostrar previsto, realizado e saldo sem oferecer conversão na página. A visão geral e o orçamento usam o mesmo seletor de totais; tabelas largas preservam comparação por rolagem regional sem criar overflow global. **Automatizado:** `src/App.test.jsx`; `src/lib/budget.test.js`; `src/pages/Budget.test.jsx`.
- **AC-ORCAMENTO-05 — Custos de deslocamento:** somar ao previsto os custos preferenciais em reais ou com equivalente total em reais explicitamente informado; calcular custos por pessoa conforme a quantidade de viajantes efetivos da viagem e excluir trajetos vinculados a uma despesa já cadastrada. Membros/colaboradores compartilhados não alteram essa quantidade. A visão geral e o orçamento aplicam a mesma regra de inclusão. Ao carregar trechos e deslocamentos locais antigos, o valor inválido `[object Object]` equivale a vínculo vazio. **Automatizado:** `src/App.test.jsx`; `src/lib/budget.test.js`; `src/lib/movements.test.js`.
- **AC-ORCAMENTO-06 — Registros legados estrangeiros ou sem moeda identificada:** manter moeda, valores originais e taxa histórica, excluir valores legados dos totais até que seus equivalentes em BRL sejam informados explicitamente, sem transferir uma taxa para o valor do custo. **Automatizado:** `src/App.test.jsx`.
- **AC-ORCAMENTO-07 — Viajantes do orçamento:** oferecer os participantes reais da viagem por identidade estável, manter a opção Compartilhado, preservar registros antigos sem inferir identidade e identificar membros removidos ou não verificáveis sem atribuir seus custos a outra pessoa. O seletor permanece alcançável por teclado e toque quando o formulário é rolado em tela móvel. **Automatizado:** `src/App.test.jsx`; `src/components/FormModal.test.jsx`; `src/lib/budgetTravelers.test.js`.
- **AC-RESERVA-01 — Cadastro de reserva:** uma reserva cadastrada é listada com status e campos manuais; trechos de transporte continuam na sua área de origem. **Automatizado:** `src/App.test.jsx`.
- **AC-RESERVA-02 — Formulário isolado:** criar e editar reservas preserva tipo, destino, datas, valor, moeda, status, link e notas; um intervalo invertido ou valor negativo é rejeitado sem criar registro, com o erro encaminhado ao campo ativo e o rascunho preservado. Em tela móvel, o último campo, o erro e as ações de salvar/cancelar permanecem alcançáveis por rolagem com teclado virtual. **Automatizado:** `src/App.test.jsx`; `src/components/FormModal.test.jsx`; `src/lib/recordForms.test.js`.

## Matriz de rastreabilidade

| Crit?rio | Teste automatizado |
|---|---|
| AC-ORCAMENTO-01, AC-ORCAMENTO-05, AC-ORCAMENTO-06, AC-ORCAMENTO-07, AC-RESERVA-01, AC-RESERVA-02 | `src/App.test.jsx`; `src/lib/recordForms.test.js` |
| AC-ORCAMENTO-01, AC-ORCAMENTO-05 | `src/lib/budget.test.js`; `src/pages/Budget.test.jsx` |
| AC-ORCAMENTO-07 | `src/components/FormModal.test.jsx`; `src/lib/budgetTravelers.test.js` |
| AC-RESERVA-02 | `src/App.test.jsx`; `src/components/FormModal.test.jsx`; `src/lib/recordForms.test.js` |
| AC-ORCAMENTO-05 | `src/lib/movements.test.js`, `src/App.test.jsx` (vínculos e totais) |
