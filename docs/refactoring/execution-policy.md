# Política de execução da refatoração

- Uma conversa trata de um PR. Há no máximo um PR em execução por vez.
- Não usar subagentes por padrão e não executar implementações em paralelo.
- Ler apenas o contexto mínimo: instruções, roadmap, progresso, especificação
  do PR, decisões arquiteturais e arquivos diretamente relacionados.
- Reutilizar decisões existentes; não refazer a auditoria nem criar dependência
  sem necessidade demonstrada.
- Preservar implementações parciais, aparência e comportamento da aplicação.
- Seguir a [ordem de validação](#validação) também nas correções de CI.
- Atualizar obrigatoriamente `progress.md` com estado, evidências e pendências.
- Após interrupção, recuperar branch, diff, testes e artefatos parciais descritos
  no progresso antes de continuar.
- Evitar alterações fora do escopo e não iniciar automaticamente o PR seguinte.
- Abrir cada PR contra `main`; merge exige aprovação humana.
- Não modificar Supabase remoto, schema, RLS ou migrations durante a Onda 1.

## Validação

1. Antes de editar, atualize `origin/main` e confirme a paridade da base com
   o GitHub. Ao retomar uma branch, preserve o trabalho existente.
2. Para cada arquivo funcional, confira todos os `criteria-scope` em
   `docs/criteria/`. Atualize os critérios com ID em cada área afetada,
   a matriz e os caminhos pertinentes. Alterar apenas o escopo ou a matriz
   é insuficiente. Inclua cada ID alterado no título de um teste novo ou
   modificado. Para código compartilhado, cubra ao menos uma área relevante.
3. Execute os testes direcionados, `npm test` e `npm run build`. Registre em
   `progress.md` os resultados observados e as verificações ainda pendentes.
4. Faça o commit. Atualize `origin/main` e confira com `git status --short` e
   `git diff --name-only origin/main...HEAD` se todas as mudanças da etapa
   estão no histórico. O gate ignora arquivos sem commit, inclusive após
   `git add`.
5. **Após o commit e antes do push**, rode `npm run check:criteria -- origin/main`.
   Se falhar, bloqueie o push. Para mudanças funcionais, exija a confirmação
   “Código funcional, critérios por área e testes estão rastreados.”
   Nesse caso, “não se aplica” bloqueia o push mesmo com código de saída
   zero. Confira a base e o commit. Para mudanças fora do escopo do gate,
   registre “não se aplica” quando for esse o resultado.
6. Publique o commit verificado e abra ou atualize o PR contra `main`.
   Acompanhe `CI / quality-gate` no GitHub até o fim. Só declare a validação
   concluída se o job passar para o SHA atual do PR. Informe o SHA e o link
   da execução. Se não puder confirmar o resultado, relate a pendência.
7. Corrija falhas na mesma branch. Repita os testes pertinentes e o gate
   após cada novo commit ou emenda, antes de publicar novamente. Confira a
   nova execução da CI.

## Encerramento

A etapa da conversa não muda com o merge. Entregue o prompt junto com o PR
para revisão. Ao receber “merge feito” ou confirmar o merge em outra
mensagem, atualize o prompt na mesma resposta, sem esperar um pedido.

1. Confira no GitHub o PR da etapa, a base `main`, o merge e os PRs ativos.
   Cruze [progresso](progress.md) e [roadmap](roadmap.md) com as dependências
   da próxima ficha. Siga a ordem das etapas do roadmap, independentemente
   da numeração dos PRs do GitHub. Um PR fechado sem merge não conclui
   a etapa.
2. Se o merge estiver pendente, indique a próxima etapa como condicional e
   diga quando usar o prompt. Após o merge, confirme a elegibilidade. Se a
   próxima etapa já tiver PR aberto, adapte o prompt para retomá-lo sem
   duplicar nem pular. Se faltar confirmação, indique o bloqueio e dê um
   prompt de verificação sem implementação. Ao terminar o roadmap, informe
   que não há próxima etapa e encerre sem sugerir outra execução.
3. Encerre a resposta com os quatro itens abaixo. Substitua os campos por
   valores reais. Consulte a [política de modelo](model-policy.md) para a
   etapa de destino, inclusive quando o esforço mudar entre etapas.

- **Próximo PR** — PR NN — título e condição de início
- **Modelo recomendado** — GPT-5.6
- **Raciocínio recomendado** — esforço da linha NN
- **Prompt para nova conversa**

```text
Use $refactoring para executar somente o PR NN — TÍTULO a partir da main atual. Recomendação para o PR NN — GPT-5.6, raciocínio ESFORÇO. Confirme o merge de #ANTERIOR e as dependências. Pare se houver bloqueio ou outro PR ativo. Valide os critérios após o commit e antes do push. Acompanhe a CI do último commit até o fim. Ao encerrar, entregue o prompt da nova conversa com o modelo e o raciocínio da etapa seguinte e pare.
```

O prompt é para o usuário copiar. Nesta conversa, não execute a etapa
seguinte. Oriente o usuário a abrir uma nova conversa para essa execução.
Não crie branch, commit ou PR para registrar o merge. Atualize a linha
anterior de `progress.md` no próximo PR autorizado. Correções da etapa
em revisão permanecem na mesma branch.
