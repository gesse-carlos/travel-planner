---
name: refactoring
description: Executa um único PR da refatoração arquitetural, respeitando dependências e retomada.
---

# Refatoração incremental

1. Leia `AGENTS.md`, `docs/refactoring/progress.md`, `roadmap.md` e a
   especificação do PR solicitado. Atualize a referência de `main`.
2. Identifique o próximo PR elegível ou valide o PR específico solicitado;
   confirme dependências, merges e estado no GitHub.
3. Leia somente os arquivos relevantes, informe o modelo e raciocínio
   recomendados e recupere trabalho parcial antes de editar.
4. Crie uma branch apropriada a partir de `origin/main` e implemente somente o
   PR selecionado, preservando comportamento, aparência e decisões existentes.
5. Rode testes direcionados e depois as validações finais. Corrija falhas de CI
   na mesma branch, sem ampliar o escopo.
6. Atualize critérios quando aplicável e sempre atualize `progress.md` com
   evidências, limitações, estado e próxima ação.
7. Abra o PR contra `main`, acompanhe o CI e corrija falhas relacionadas ao
   escopo. Encerre aguardando merge humano; não inicie o PR seguinte.

Para o próximo PR, use: `Execute o próximo PR elegível da refatoração.` Para uma
etapa específica, use: `Execute somente o PR NN da refatoração.` Bloqueie a
execução se uma dependência não estiver mergeada ou se houver outro PR ativo.
