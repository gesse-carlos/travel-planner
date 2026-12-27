# Política de execução da refatoração

- Uma conversa trata de um PR. Há no máximo um PR em execução por vez.
- Não usar subagentes por padrão e não executar implementações em paralelo.
- Ler apenas o contexto mínimo: instruções, roadmap, progresso, especificação
  do PR, decisões arquiteturais e arquivos diretamente relacionados.
- Reutilizar decisões existentes; não refazer a auditoria nem criar dependência
  sem necessidade demonstrada.
- Preservar implementações parciais, aparência e comportamento da aplicação.
- Usar testes direcionados durante o desenvolvimento e a suíte completa na
  validação final. Correções de CI pertencem à mesma branch quando necessárias.
- Atualizar obrigatoriamente `progress.md` com estado, evidências e pendências.
- Após interrupção, recuperar branch, diff, testes e artefatos parciais descritos
  no progresso antes de continuar.
- Evitar alterações fora do escopo e não iniciar automaticamente o PR seguinte.
- Abrir cada PR contra `main`; merge exige aprovação humana.
- Não modificar Supabase remoto, schema, RLS ou migrations durante a Onda 1.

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
Use $refactoring para executar somente o PR NN — TÍTULO a partir da main atual. Recomendação para o PR NN — GPT-5.6, raciocínio ESFORÇO. Confirme o merge de #ANTERIOR e as dependências. Pare se houver bloqueio ou outro PR ativo. Ao encerrar, entregue o prompt da nova conversa com o modelo e o raciocínio da etapa seguinte e pare.
```

O prompt é para o usuário copiar. Nesta conversa, não execute a etapa
seguinte. Oriente o usuário a abrir uma nova conversa para essa execução.
Não crie branch, commit ou PR para registrar o merge. Atualize a linha
anterior de `progress.md` no próximo PR autorizado. Correções da etapa
em revisão permanecem na mesma branch.
