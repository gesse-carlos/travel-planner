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
| 04 | Em revisão | 03 | PR #64 aberto a partir da branch `refactor/onda1-04-sincronizacao`, baseada em `origin/main` (`882405e`), SHA atual `0f9052a`. Recuperação seletiva de `296ef61`, `f4e5365` e `df43826`; o agregador `6ee38dd` não foi mergeado. Reducer/hook de sincronização, pendência, edição concorrente, participantes compartilhados e exportação foram integrados. Validação local: `npm test` (255 testes), `npm run build`, `npm run check:criteria -- origin/main` e `git diff --check`; Vercel passou no PR. Próxima ação: aguardar revisão e merge humano. |
| 05 | Concluído | 01 | PR #60 mergeado; `shared/ui` e correções de diálogo/seleção. |
| 06–17 | Planejado | Conforme roadmap | Executar somente após dependências; consultar a especificação individual. |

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

O PR 04 aguarda revisão e merge humano. Depois do merge, o próximo PR elegível
é o 06, conforme o roadmap; não o inicie automaticamente. Recomendação inicial:
GPT-5.6, raciocínio Extra-alto para o PR 04 e Médio para o PR 06.
