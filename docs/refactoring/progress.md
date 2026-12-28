# Progresso da refatoração

Base documental: auditoria e arquitetura versionadas no PR #58. Atualize a
linha da etapa no PR correspondente, registrando mudança, testes, limitações e
próxima ação. A preparação administrativa foi mergeada no PR #61. As branches
de recuperação abaixo foram consultadas; elas não foram mergeadas.

| Etapa | Estado | Dependências | Evidência / próxima ação |
| --- | --- | --- | --- |
| 01 | Concluído | — | PR #58 mergeado; documentação arquitetural e roadmap. |
| 02 | Concluído | 01 | PR #59 mergeado; sessão, seleção e armazenamento local isolados. |
| 03 | Concluído | 02 | PR #63 mergeado em `origin/main` (`27c675a`); contratos de Auth, colaboração, viagens, ícones e Realtime cobertos por testes de serviço. |
| 04 | Concluído | 03 | PR #64 mergeado em `origin/main` (`e30f3cb`); reducer/hook de sincronização, pendência, edição concorrente, participantes compartilhados e exportação integrados. |
| 05 | Concluído | 01 | PR #60 mergeado; `shared/ui` e correções de diálogo/seleção. |
| 06 | Concluído | 04 | PR #65 mergeado em `origin/main` (`4638c21`); totais e saldo usam `src/lib/budget.js`, e a regra R16 usa somente `trip.travelers`, com mínimo de um, sem contar membros colaboradores. |
| 07 | Concluído | 04, 06 | PR #66 mergeado em `origin/main` (`e2837a1`); visitas repetidas e bate-voltas reconciliados no cronograma. |
| 08 | Concluído | 04 | PR #67 e PR #68 mergeados em `origin/main` (`7b65593`); ações nomeadas por lista e handlers de edição extraídos em `src/pages/Checklists.jsx` e `src/components/Checklist.jsx`, preservando o formato do documento e a proteção contra edição concorrente. Validação anterior: suíte completa (261 testes), build, gate de critérios e CI passaram. |
| 09 | Concluído | 04 | PR #69 mergeado em `origin/main` (`cc40d3d`). Configurações, validações e ações de documentos/reservas foram isoladas em `src/lib/recordForms.js` e nas páginas, mantendo o `FormModal` genérico e os registros legados. Evidências: 88 testes direcionados, 266 testes na suíte completa, build, gate de critérios e Vercel passaram. |
| 10 | Concluído | 03, 04 | PR #71 mergeado em `main` (`5bbf9c1`). Ações de saída segura e carregamento/edição de identidade foram isolados em `src/features/account/actions/accountActions.js` e `src/features/account/hooks/useAccountProfile.js`, preservando respostas tardias, falhas explícitas e contratos existentes. Evidências: 22 testes direcionados, 268 testes na suíte completa, build, gate de critérios e Vercel passaram. |
| 11 | Concluído | 04, 06, 07 | PR #74 mergeado em `origin/main` (`f4efe90`). Regras de trechos/deslocamentos, ações, configuração de formulários e importação do Google Maps foram separadas em `src/features/transport/`, preservando wrappers legados, dados antigos e fallback manual. |
| 12 | Concluído | 04, 07, 11 | PR #76 mergeado em `origin/main` (`429568c`). Regras de datas e conciliação foram isoladas em `src/features/stay/`, preservando registros legados e conciliação com etapas. Evidências: 109 testes direcionados, 276 testes na suíte completa, build e gate de critérios aprovados. Sem migrations, schema/RLS ou Supabase remoto. |
| 13 | Concluído | 04, 07, 12 | PR #77 mergeado em `origin/main` (`fea0b76`). Regras puras de calendário e ordenação de atividades foram isoladas em `src/features/itinerary/`; a navegação seleciona o primeiro dia do mês visível e invalida mês/dia ao trocar de viagem. Evidências anteriores: 5 testes direcionados, 281 testes na suíte completa, build aprovado e gate de critérios executado. Sem migrations, schema/RLS ou Supabase remoto. |
| 14 | Concluído | 06, 07, 09, 10, 11, 12, 13 | PR #78 mergeado em `origin/main` (`a7f4ea4`). O seletor composto `getDashboardSummary` reutiliza os resumos de cronograma e orçamento e centraliza agenda, pendências e hospedagens para a composição da visão geral. CI aprovado. |
| 15 | Concluído | 07, 11, 12, 13, 14 | PR #79 mergeou a implementação em `main` (`f17e854`) e PR #81 registrou a validação final (`1d2afcf`). O documento de impressão inclui deslocamentos locais preferenciais, mantém voos sem dias alocados e exibe legenda explícita. CI, Vercel e GitGuardian aprovados. |
| 16 | Concluído | 14, 15 | PR #82 mergeado em `origin/main` (`c5934a6`). Shell visual extraído para `src/components/AppLayout.jsx`, preservando estado, ações, temas, responsividade e impressão. CI e build aprovados. |
| 17 | Em revisão | 16 | Branch `refactor/onda4-17-desempenho` criada a partir de `origin/main` (`c5934a6`). Baseline: `npm test` 284 testes; build JS 351,74 kB (107,12 kB gzip). Participantes não repetem RPC ao mudar apenas a versão do documento; URLs assinadas de ícones só revalidam quando a lista/caminhos mudam. Evidências atuais: 286 testes, build JS 351,85 kB (107,14 kB gzip). `npm run test:integration` bloqueado sem credenciais do Supabase local (`SUPABASE_TEST_URL`/`SUPABASE_TEST_ANON_KEY`); nenhum serviço remoto foi usado. Gate de critérios será executado após o commit, antes do push; depois acompanhar a CI do último SHA. |

## Recuperação dos trabalhos parciais

1. Atualize `origin/main` e preserve qualquer branch ou diff existente; não use
   reset destrutivo.
2. Consulte as referências confirmadas em [PR-03](tasks/PR-03.md) e
   [PR-04](tasks/PR-04.md). Registre SHA e origem antes de reaplicar algo.
3. Compare a `main` atual com cada commit e mantenha somente mudanças
   comprovadamente pertencentes ao PR. Não faça merge das branches de recovery;
   use-as como fonte de patches seletivos em uma nova branch baseada em `main`.
   Preserve especialmente o isolamento de chaves em `src/trip/storage/` e os
   hooks existentes.
4. Rode testes direcionados, registre falhas e continue em branch do PR; não
   dependa do histórico desta conversa.

## Recuperação após interrupção

Para retomar o PR 04 sem depender desta conversa, atualize a `origin/main`,
confira o branch `refactor/onda1-04-sincronizacao` e leia
`tasks/PR-04.md`. O estado de sincronização está em
`src/trip/model/tripReducer.js`, `src/trip/hooks/useTripSync.js` e
`src/trip/sync/`; as consultas compartilhadas estão em
`src/trip/hooks/useTripParticipants.js`. Preserve a branch e a cópia local de
pendências, rode os testes direcionados antes de qualquer alteração e não
reaplique a branch de recovery nem altere o Supabase remoto.

## Próxima ação

Aguardar revisão e merge humano do PR 15 — Impressão. Não iniciar o PR 16
automaticamente. Para a próxima conversa, usar GPT-5.6 com raciocínio Médio e
executar somente o PR 16 após confirmar o merge do PR 15, a dependência e os
PRs ativos no GitHub.
