---
name: refactoring
description: Executa um único PR do ciclo ativo ou encerra a etapa após o merge com o prompt da nova conversa.
---

# Refatoração incremental e manutenção pós-refatoração

1. Leia `AGENTS.md` e identifique o ciclo ativo. Se `docs/maintenance/roadmap.md`
   estiver ativo, use `docs/maintenance/execution-policy.md`, `audit.md`,
   `progress.md` e a ficha da unidade solicitada. Caso contrário, use os
   documentos históricos em `docs/refactoring/`. Se a conversa já tratou de um
   PR, mantenha a mesma unidade. Para revisão ou CI, corrija o mesmo PR.
   Ao receber notícia de merge ou pedido de próximo passo, vá direto ao
   encerramento, mesmo se a próxima etapa já estiver liberada.
2. Para iniciar, exija uma nova conversa com pedido de execução. Não use
   subagentes. Atualize
   `origin/main`, confirme a paridade da base e confira progresso, roadmap,
   dependências e PRs no GitHub.
   Valide o PR solicitado ou identifique o próximo elegível. Não duplique
   trabalho ativo nem avance com dependências pendentes.
3. Consulte só a especificação selecionada e os arquivos relevantes. Informe
   modelo e raciocínio conforme a política do ciclo ativo. Recupere
   trabalho parcial antes de editar.
4. Crie a branch a partir de `origin/main` ou retome a existente. Implemente
   somente essa unidade, preservando comportamento, aparência e decisões. Na
   preparação documental, altere somente documentação, `AGENTS.md` e esta
   skill; não inicie COR-01 nem qualquer correção funcional.
5. Siga a ordem de validação da política do ciclo ativo
   (`docs/maintenance/execution-policy.md` ou
   `docs/refactoring/execution-policy.md`).
   Para mudanças funcionais, confira todos os `criteria-scope` e atualize
   critérios, matrizes e testes com os respectivos IDs em cada área afetada.
   Rode testes direcionados, `npm test` e `npm run build`.
   Registre evidências e pendências no `progress.md` do ciclo ativo.
6. Faça o commit. **Após o commit e antes do push**, execute
   `npm run check:criteria -- origin/main`. Bloqueie o push se o gate falhar
   ou indicar “não se aplica” com mudanças funcionais. Repita após cada
   novo commit ou emenda.
7. Publique e abra ou atualize o PR contra `main`. Acompanhe `CI / quality-gate`
   até o fim. Corrija falhas na mesma branch e repita a validação. Só declare
   sucesso após confirmar a CI do último commit no GitHub.
8. Ao entregar o PR para revisão e ao confirmar o merge, siga o encerramento
   da [manutenção](../../../docs/maintenance/execution-policy.md#encerramento)
   ou da [refatoração histórica](../../../docs/refactoring/execution-policy.md#encerramento),
   conforme o ciclo. Sem esperar pedido, informe unidade e condições de início,
   modelo e raciocínio da unidade de destino. Entregue o prompt completo para
   nova conversa e inclua nele a instrução de repetir este passo. Não execute
   o prompt. Ao fim do plano, informe a conclusão sem criar outra unidade.
