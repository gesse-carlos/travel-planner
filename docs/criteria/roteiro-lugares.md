# Roteiro diário e lugares/atividades — critérios de aceite

<!-- criteria-area: roteiro-lugares -->
<!-- criteria-scope: src/pages/Itinerary.jsx, src/pages/Places.jsx, src/features/itinerary/, src/lib/schedule.js -->

## Critérios

### Roteiro diário e lugares/atividades

O roteiro mostra um calendário mensal, atividades do dia selecionado, ordenação manual, notas de transporte por dia e a etapa/destino correspondente. Lugares/atividades podem ser cadastrados, editados, removidos, marcados como favoritos e associados manualmente a cidade, categoria, data, horário, custo, link e observações. Deslocamentos do roteiro reutilizam os registros locais centralizados; o dia exibe cada trecho na ordem das atividades e oferece acesso direto da hospedagem a qualquer atividade, sem estimativas automáticas.

- **AC-ROTEIRO-01 — Calendário e atividades do dia:** navegar entre meses, selecionar dia, cadastrar atividade e editar/remover/ordenar as atividades desse dia; cada dia válido expõe nome acessível com data completa, seleção e presença/quantidade de atividades; no dia de troca o contexto inicial prefere o destino de chegada, mas uma atividade com cidade explícita continua podendo consultar a origem. **Automatizado:** `src/App.test.jsx` e `src/pages/Itinerary.test.jsx`.
- **AC-ROTEIRO-02 — Deslocamentos do dia:** exibir os trechos preferenciais entre hospedagem/atividades na ordem do dia e permitir consultar um trajeto direto até cada atividade. Quando um trecho consecutivo pertence a uma rota com paradas, oferecer o link da rota completa sem atribuir custos, duração ou distância totais ao trecho. **Automatizado:** `src/App.test.jsx`.
- **AC-LUGARES-01 — Cadastro e favoritos:** um lugar/atividade cadastrado é exibido; o estado favorito alterna sem perder o registro. **Automatizado:** `src/App.test.jsx`.

## Matriz de rastreabilidade

| Crit?rio | Teste automatizado |
|---|---|
| AC-ROTEIRO-01, AC-ROTEIRO-02, AC-LUGARES-01 | `src/App.test.jsx`; `src/pages/Itinerary.test.jsx` |
