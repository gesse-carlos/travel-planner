# Roteiro diário e lugares/atividades — critérios de aceite

<!-- criteria-area: roteiro-lugares -->
<!-- criteria-scope: src/pages/Itinerary.jsx, src/pages/Places.jsx -->

## Critérios

### Roteiro diário e lugares/atividades

O roteiro mostra um calendário mensal, atividades do dia selecionado, ordenação manual, notas de transporte por dia e a etapa/destino correspondente. Lugares/atividades podem ser cadastrados, editados, removidos, marcados como favoritos e associados manualmente a cidade, categoria, data, horário, custo, link e observações.

- **AC-ROTEIRO-01 — Calendário e atividades do dia:** navegar entre meses, selecionar dia, cadastrar atividade e editar/remover/ordenar as atividades desse dia. **Automatizado:** `src/App.test.jsx` navega no calendário e cadastra.
- **AC-LUGARES-01 — Cadastro e favoritos:** um lugar/atividade cadastrado é exibido; o estado favorito alterna sem perder o registro. **Automatizado:** `src/App.test.jsx`.

## Matriz de rastreabilidade

| Crit?rio | Teste automatizado |
|---|---|
| AC-ROTEIRO-01, AC-LUGARES-01 | `src/App.test.jsx` |
