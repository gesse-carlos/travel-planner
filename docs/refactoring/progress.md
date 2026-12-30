# Progresso da refatoração

**17 de 17 etapas concluídas nas quatro ondas do [plano](roadmap.md).**
O merge do PR [#83](https://github.com/gesse-carlos/travel-planner/pull/83) em 28/12/2026 encerrou a refatoração em
[`a7e8c77`](https://github.com/gesse-carlos/travel-planner/commit/a7e8c7735d5d08f3c356dd609bdc02000dfdf5d1).
Não há próxima etapa no plano original.

## Validação final

- **Antes do merge** — a [CI 177](https://github.com/gesse-carlos/travel-planner/actions/runs/52222469039/job/161491380430)
  aprovou o último commit do PR #83 (`49dcf9b`), incluindo a rastreabilidade
  entre código, critérios de aceite e testes.
- **Após o merge** — a [CI 178](https://github.com/gesse-carlos/travel-planner/actions/runs/52233803598/job/161527413447)
  aprovou o build em `main` (`a7e8c77`). Passaram 286 testes unitários em
  46 arquivos, 12 de integração e 27 de banco. Nessa execução, o verificador
  de critérios informou que a comparação com `origin/main` não se aplicava.

Na etapa 17, a falta de credenciais locais impediu o teste manual de integração.
As duas execuções da CI validaram a integração e o banco em Supabase local descartável.

| Medida | Antes da etapa 17 (`c5934a6`) | Após a etapa 17 (`a7e8c77`) |
| --- | ---: | ---: |
| Testes unitários aprovados | 284 | 286 |
| JavaScript do build | 351,74 kB | 351,85 kB |
| JavaScript com gzip | 107,12 kB | 107,14 kB |

## Entregas por onda

Cada linha identifica o PR da etapa, o commit de merge em `main` e a execução
de `CI / quality-gate` aprovada para o último commit do PR. As dependências
usam os números das etapas do plano.

### Onda 1 — Fundações

| Etapa | Estado | Dependências | PR e merge | CI | Entrega |
| --- | --- | --- | --- | --- | --- |
| 01 | Concluído | — | [#58](https://github.com/gesse-carlos/travel-planner/pull/58) `1afafba` | [108](https://github.com/gesse-carlos/travel-planner/actions/runs/51806583914/job/160161684620) | Documentação da arquitetura, do plano e das orientações para agentes. |
| 02 | Concluído | 01 | [#59](https://github.com/gesse-carlos/travel-planner/pull/59) `88dfb74` | [112](https://github.com/gesse-carlos/travel-planner/actions/runs/51825669726/job/160222585807) | Isolamento da sessão, da seleção da viagem e do armazenamento local. |
| 03 | Concluído | 02 | [#63](https://github.com/gesse-carlos/travel-planner/pull/63) `882405e` | [121](https://github.com/gesse-carlos/travel-planner/actions/runs/51905439295/job/160478338350) | Testes dos contratos de Auth, colaboração, viagens, ícones e Realtime. |
| 04 | Concluído | 03 | [#64](https://github.com/gesse-carlos/travel-planner/pull/64) `e30f3cb` | [126](https://github.com/gesse-carlos/travel-planner/actions/runs/51908829807/job/160489127758) | Sincronização, pendências, edições concorrentes, participantes compartilhados e exportação do rascunho. |
| 05 | Concluído | 01 | [#60](https://github.com/gesse-carlos/travel-planner/pull/60) `85ec1fb` | [115](https://github.com/gesse-carlos/travel-planner/actions/runs/51897056922/job/160451568557) | Componentes em `shared/ui` e correções de foco em diálogos e de seleção de valores vazios. |

### Onda 2 — Orçamento, cronograma, checklists, registros e conta

| Etapa | Estado | Dependências | PR e merge | CI | Entrega |
| --- | --- | --- | --- | --- | --- |
| 06 | Concluído | 04 | [#65](https://github.com/gesse-carlos/travel-planner/pull/65) `4638c21` | [130](https://github.com/gesse-carlos/travel-planner/actions/runs/51983579402/job/160725417078) | Totais e saldo em `src/lib/budget.js`. A regra R16 usa `trip.travelers`, com mínimo de um, sem contar colaboradores. |
| 07 | Concluído | 04, 06 | [#66](https://github.com/gesse-carlos/travel-planner/pull/66) `e2837a1` | [132](https://github.com/gesse-carlos/travel-planner/actions/runs/52010154255/job/160810397882) | Conciliação de visitas repetidas e bate-voltas no cronograma. |
| 08 | Concluído | 04 | [#67](https://github.com/gesse-carlos/travel-planner/pull/67) `e9bd577` | [135](https://github.com/gesse-carlos/travel-planner/actions/runs/52011668956/job/160815252966) | Ações por lista em `Checklists.jsx` e edição em `Checklist.jsx`, com proteção contra edições concorrentes. Suíte com 261 testes. |
| 09 | Concluído | 04 | [#69](https://github.com/gesse-carlos/travel-planner/pull/69) `cc40d3d` | [140](https://github.com/gesse-carlos/travel-planner/actions/runs/52044743159/job/160921556957) | Formulários e regras de documentos e reservas em `src/lib/recordForms.js` e nas páginas. `FormModal` genérico e registros legados preservados. 88 testes direcionados e 266 na suíte. |
| 10 | Concluído | 03, 04 | [#71](https://github.com/gesse-carlos/travel-planner/pull/71) `5bbf9c1` | [145](https://github.com/gesse-carlos/travel-planner/actions/runs/52062354184/job/160978076437) | Saída segura e edição de identidade em `accountActions.js` e `useAccountProfile.js`, com tratamento de respostas tardias e erros. 22 testes direcionados e 268 na suíte. |

### Onda 3 — Transportes, hospedagens, roteiro, visão geral e impressão

| Etapa | Estado | Dependências | PR e merge | CI | Entrega |
| --- | --- | --- | --- | --- | --- |
| 11 | Concluído | 04, 06, 07 | [#74](https://github.com/gesse-carlos/travel-planner/pull/74) `f4efe90` | [151](https://github.com/gesse-carlos/travel-planner/actions/runs/52197282451/job/161410595939) | Trechos, deslocamentos, formulários e importação do Google Maps em `src/features/transport/`, com compatibilidade legada e preenchimento manual. |
| 12 | Concluído | 04, 07, 11 | [#76](https://github.com/gesse-carlos/travel-planner/pull/76) `429568c` | [157](https://github.com/gesse-carlos/travel-planner/actions/runs/52203505514/job/161430525687) | Datas e conciliação de hospedagens em `src/features/stay/`, com limites inclusivos, destinos repetidos e registros legados. 109 testes direcionados e 276 na suíte. |
| 13 | Concluído | 04, 07, 12 | [#77](https://github.com/gesse-carlos/travel-planner/pull/77) `fea0b76` | [160](https://github.com/gesse-carlos/travel-planner/actions/runs/52209809159/job/161450853930) | Calendário e atividades em `src/features/itinerary/`. A navegação seleciona o primeiro dia do mês e limpa a seleção ao trocar de viagem. 5 testes direcionados e 281 na suíte. |
| 14 | Concluído | 06, 07, 09, 10, 11, 12, 13 | [#78](https://github.com/gesse-carlos/travel-planner/pull/78) `a7f4ea4` | [164](https://github.com/gesse-carlos/travel-planner/actions/runs/52214557261/job/161466004318) | `getDashboardSummary` reúne os resumos de cronograma, orçamento, agenda, pendências e hospedagens. |
| 15 | Concluído | 07, 11, 12, 13, 14 | [#79](https://github.com/gesse-carlos/travel-planner/pull/79) `f17e854` | [170](https://github.com/gesse-carlos/travel-planner/actions/runs/52218173378/job/161477594096) | Impressão de deslocamentos locais preferenciais, voos sem dias alocados e legenda do cronograma. Rastreabilidade corrigida antes do merge. |

### Onda 4 — Layout, desempenho e revisão

| Etapa | Estado | Dependências | PR e merge | CI | Entrega |
| --- | --- | --- | --- | --- | --- |
| 16 | Concluído | 14, 15 | [#82](https://github.com/gesse-carlos/travel-planner/pull/82) `c5934a6` | [174](https://github.com/gesse-carlos/travel-planner/actions/runs/52220168291/job/161483983397) | Composição visual em `src/components/AppLayout.jsx`, preservando estado, ações, temas, responsividade e impressão. |
| 17 | Concluído | 03–16 | [#83](https://github.com/gesse-carlos/travel-planner/pull/83) `a7e8c77` | [177](https://github.com/gesse-carlos/travel-planner/actions/runs/52222469039/job/161491380430) | Desempenho e revisão final. Alterar apenas a versão da viagem deixou de disparar novas consultas de participantes e de URLs assinadas dos ícones. |

## Histórico de apoio

- Os PRs [#61](https://github.com/gesse-carlos/travel-planner/pull/61) e [#62](https://github.com/gesse-carlos/travel-planner/pull/62) documentaram a execução incremental e a
  recuperação das etapas [03](tasks/PR-03.md) e [04](tasks/PR-04.md).
  As branches de recuperação serviram de referência, sem merge direto.
  O [registro anterior ao encerramento](https://github.com/gesse-carlos/travel-planner/blob/a7e8c7735d5d08f3c356dd609bdc02000dfdf5d1/docs/refactoring/progress.md#recuperação-dos-trabalhos-parciais)
  preserva as instruções usadas na retomada.
- Os PRs [#68](https://github.com/gesse-carlos/travel-planner/pull/68), [#70](https://github.com/gesse-carlos/travel-planner/pull/70) e [#81](https://github.com/gesse-carlos/travel-planner/pull/81) registraram a conclusão ou a
  validação das etapas 08, 09 e 15, respectivamente.
- Os PRs [#73](https://github.com/gesse-carlos/travel-planner/pull/73), [#75](https://github.com/gesse-carlos/travel-planner/pull/75) e [#80](https://github.com/gesse-carlos/travel-planner/pull/80) definiram a passagem entre
  conversas, a paridade da base e a [validação após o commit](execution-policy.md#validação).

## Questão em aberto

A [evolução do banco](../architecture/decisions.md#questões-em-aberto) depende
de medições de tamanho do documento, tempo de sincronização e conflitos.
Essa decisão fica fora das 17 etapas concluídas.
