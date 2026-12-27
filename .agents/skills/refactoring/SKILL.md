---
name: refactoring
description: Executa um único PR da refatoração ou encerra a etapa após o merge com o prompt da nova conversa.
---

# Refatoração incremental

1. Leia `AGENTS.md` e `docs/refactoring/execution-policy.md`. Se a conversa já
   tratou de um PR, mantenha a etapa. Para revisão ou CI, corrija o mesmo PR.
   Ao receber notícia de merge ou pedido de próximo passo, vá direto ao
   encerramento, mesmo se a próxima etapa já estiver liberada.
2. Para iniciar, exija uma nova conversa com pedido de execução. Atualize
   `origin/main`, confira progresso, roadmap, dependências e PRs no GitHub.
   Valide o PR solicitado ou identifique o próximo elegível. Não duplique
   trabalho ativo nem avance com dependências pendentes.
3. Consulte só a especificação selecionada e os arquivos relevantes. Informe
   modelo e raciocínio conforme `docs/refactoring/model-policy.md`. Recupere
   trabalho parcial antes de editar.
4. Crie a branch a partir de `origin/main` ou retome a existente. Implemente
   somente essa etapa, preservando comportamento, aparência e decisões.
5. Rode testes direcionados e as validações finais. Atualize critérios quando
   aplicável e `docs/refactoring/progress.md` com evidências e pendências.
6. Abra o PR contra `main`, acompanhe o CI e corrija falhas na mesma branch.
7. Ao aguardar merge humano e ao confirmá-lo, siga a seção **Encerramento**
   da política de execução. Entregue espontaneamente a etapa, o modelo,
   o raciocínio e o prompt para a nova conversa. Pare sem executar o prompt.
