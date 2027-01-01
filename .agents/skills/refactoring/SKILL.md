---
name: refactoring
description: Orienta um único PR de UI/UX, manutenção ou refatoração e entrega o prompt da próxima conversa na revisão e no merge.
---

# Execução e encerramento por ciclo

1. Leia `AGENTS.md` e identifique o ciclo pelo pedido e pelo código da unidade.
   Na pasta do ciclo, use `roadmap.md`, `progress.md`, `execution-policy.md`,
   `model-policy.md` e somente a ficha de destino.
   - Para `UI-*`, siga o [plano de UI/UX](../../../docs/ui-ux/roadmap.md).
     Resolva a ficha em `docs/ui-ux/tasks/<código>.md`, por exemplo
     [UI-02](../../../docs/ui-ux/tasks/UI-02.md). Leia as evidências vinculadas.
     A presença do plano de manutenção não muda o ciclo de uma unidade de UI/UX.
   - Para `COR-*`, `MAN-*` e `GOV-*`, siga `docs/maintenance/` e seu `audit.md`.
   - Para uma etapa da refatoração histórica, consulte `docs/refactoring/`.

   Se a conversa já tratou de um PR, mantenha a mesma unidade.
   Para revisão ou CI, corrija o mesmo PR.
   Ao receber notícia de merge ou pedido de próximo passo, vá direto ao
   encerramento, mesmo se a próxima etapa já estiver liberada.
2. Para iniciar, exija uma nova conversa com pedido de execução. Não use
   subagentes. Atualize `origin/main`, confirme a paridade da base e confira progresso, roadmap,
   dependências e PRs no GitHub.
   Valide o PR solicitado ou identifique o próximo elegível. Não duplique
   trabalho ativo nem avance com dependências pendentes.
3. Consulte só a especificação selecionada e os arquivos relevantes. Informe
   modelo e raciocínio conforme a política do ciclo ativo. Recupere
   trabalho parcial antes de editar.
4. Crie a branch a partir de `origin/main` ou retome a existente. Implemente
   somente essa unidade, preservando decisões e comportamentos fora do escopo.
   Na preparação documental, altere somente documentação, `AGENTS.md` e esta
   skill. Não inicie nenhuma correção funcional.
5. Siga a ordem de validação da política do ciclo ativo
   (`docs/ui-ux/execution-policy.md`, `docs/maintenance/execution-policy.md` ou
   `docs/refactoring/execution-policy.md`).
   Para mudanças funcionais, confira todos os `criteria-scope` e atualize
   critérios, matrizes e testes com os respectivos IDs em cada área afetada.
   Rode testes direcionados, `npm test` e `npm run build`.
   Registre evidências e pendências no `progress.md` do ciclo ativo.
6. Faça o commit. **Após o commit e antes do push**, atualize `origin/main`,
   confira a base e o diff dos commits e execute
   `npm run check:criteria -- origin/main`. Bloqueie o push se o gate falhar
   ou indicar “não se aplica” com mudanças funcionais. Repita após cada
   novo commit ou emenda.
7. Com autorização, publique e abra ou atualize o PR contra `main`. Acompanhe `CI / quality-gate`
   até o fim. Corrija falhas na mesma branch e repita a validação. Só declare
   sucesso após confirmar a CI do último commit no GitHub.
8. Ao entregar o PR para revisão e ao confirmar o merge, siga o encerramento
   de [UI/UX](../../../docs/ui-ux/execution-policy.md#encerramento),
   da [manutenção](../../../docs/maintenance/execution-policy.md#encerramento)
   ou da [refatoração histórica](../../../docs/refactoring/execution-policy.md#encerramento),
   conforme o ciclo. Sem esperar pedido, informe unidade e condições de início,
   modelo e raciocínio da unidade de destino. Entregue o prompt completo para
   nova conversa e inclua nele a instrução de repetir este passo. Não execute
   o prompt. Ao fim do plano, informe a conclusão sem criar outra unidade.
