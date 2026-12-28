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
7. Entregar link do PR, arquivos alterados, validações, pendências e o prompt
   completo da próxima unidade. O prompt deve condicionar a execução ao merge
   deste PR e a uma nova conversa.

## Critérios de contenção

Se uma otimização depender de bytes, frequência, tempo, expiração, cache ou
ganho demonstrável, medir primeiro e registrar o resultado. Evidência ausente
bloqueia a otimização, não autoriza uma implementação por conveniência.

Nenhuma unidade pode substituir decisões existentes sobre React, hooks, RPC
versionada, JSONB, RLS, origem local, sincronização ou contagem de viajantes
sem uma decisão explícita e evidência compatível.
