# Política de execução da manutenção

## Escopo e conversa

- Uma conversa trata de um único PR do ciclo de manutenção.
- A preparação documental não inicia COR-01 e não implementa correções.
- Não usar subagentes, não refazer a auditoria e não alterar código funcional,
  dependências, migrations, schema ou Supabase remoto fora de uma ficha
  autorizada.
- Preservar decisões arquiteturais, histórico da refatoração e comportamento
  existente. Ler somente o contexto necessário.
- Merge exige aprovação humana.

## Ordem obrigatória

1. Atualizar `origin/main`, conferir `git status`, `git rev-parse` e confirmar
   paridade com o SHA remoto. Resolver divergências antes de criar branch ou
   editar.
2. Ler `AGENTS.md`, a auditoria, arquitetura, progresso, roadmap e apenas a
   ficha e os arquivos diretamente relacionados à unidade.
3. Criar ou retomar a branch a partir de `origin/main` e alterar somente o
   escopo da ficha. Uma unidade condicional precisa primeiro produzir a
   medição ou reprodução que a ficha exige.
4. Rodar validações direcionadas, `npm test` e `npm run build`. Para mudanças
   documentais, revisar diff, links, âncoras e ausência de código funcional.
5. Fazer o commit. Depois do commit e antes do push, atualizar `origin/main`,
   conferir `git status --short` e `git diff --name-only origin/main...HEAD`, e
   rodar `npm run check:criteria -- origin/main`. Bloquear o push se houver
   erro; registrar explicitamente quando o gate disser que não se aplica a um
   diff exclusivamente documental.
6. Publicar, abrir PR contra `main` e acompanhar `CI / quality-gate` até o fim
   no SHA atual. Se houver falha, corrigir na mesma branch e repetir toda a
   validação após cada novo commit.
7. Entregar o link do PR, arquivos alterados, validações, SHA final, link da
   CI e pendências. Incluir o [encerramento](#encerramento) na mesma resposta.

## Encerramento

Ao entregar o PR para revisão e novamente ao confirmar o merge, atualize e
entregue a orientação abaixo **sem esperar pedido**, mesmo que o prompt
recebido não mencione a próxima unidade. A conversa continua vinculada ao
PR atual.

1. Confira no GitHub a base `main`, o merge e os PRs abertos. Cruze o
   [progresso](progress.md) com a ordem do [roadmap](roadmap.md) e as
   dependências da [ficha de destino](tasks/). Fechar sem merge não conclui
   uma unidade.
2. Enquanto o PR atual aguarda merge humano, condicione a próxima execução
   a esse merge. Depois, confirme a elegibilidade. Se já houver PR da próxima
   unidade, oriente a retomada na mesma branch. Se faltar outra condição
   ou houver PR concorrente, indique o bloqueio e dê um prompt apenas para
   verificar a pendência, sem implementar nem pular a unidade.
3. Informe **próxima unidade e condição de início**, **modelo recomendado**
   e **raciocínio inicial**. Consulte a linha da unidade de destino na
   [política de modelo](model-policy.md), sem herdar o esforço do PR atual.
4. Entregue um **prompt completo para nova conversa** em bloco de texto.
   Preencha os campos abaixo com dados reais e adapte o pedido à situação do
   passo 2. Mantenha o último parágrafo em todo prompt de execução ou retomada
   para que a próxima conversa também entregue a orientação seguinte.

```text
Projeto Rota — gesse-carlos/travel-planner. Use $refactoring em nova conversa.
Unidade <código e objetivo>. Modelo <modelo>. Raciocínio <esforço inicial>.
Confirme no GitHub o merge humano de <PR> em main, <dependências e condições>
e a ausência de PR concorrente. Se houver bloqueio, informe-o e pare.
Atualize origin/main e confira a paridade antes de criar branch ou editar.
Leia AGENTS.md, docs/maintenance/execution-policy.md e <ficha da unidade>.
Execute somente <escopo e critérios de aceite>. Valide <testes específicos>,
npm test e npm run build. Após cada commit e antes do push, execute
npm run check:criteria -- origin/main. Bloqueie o push se falhar ou se indicar
“não se aplica” em mudança funcional. Publique ou atualize o PR contra main,
acompanhe a CI do SHA final e deixe o merge para aprovação humana.

Ao entregar o PR e ao confirmar o merge, siga o Encerramento da manutenção.
Informe a próxima unidade e condições, modelo e raciocínio de destino.
Entregue o prompt completo para nova conversa, repita nele este parágrafo
e pare sem iniciar outra unidade. Se o plano acabou, informe a conclusão.
```

Na última unidade do plano, dispense o prompt seguinte. Indique o merge
pendente enquanto o PR estiver aberto e confirme o fim do ciclo após o merge.
A entrega do prompt nunca autoriza executar outra unidade nesta conversa.

## Critérios de contenção

Se uma otimização depender de bytes, frequência, tempo, expiração, cache ou
ganho demonstrável, medir primeiro e registrar o resultado. Evidência ausente
bloqueia a otimização, não autoriza uma implementação por conveniência.

Nenhuma unidade pode substituir decisões existentes sobre React, hooks, RPC
versionada, JSONB, RLS, origem local, sincronização ou contagem de viajantes
sem uma decisão explícita e evidência compatível.
