# Execução das unidades de UI/UX

[Plano](roadmap.md) · [Progresso](progress.md) · [Modelo e raciocínio](model-policy.md)

Use esta política para UI-01 a UI-05, inclusive no encerramento do PR de
governança. Uma conversa de execução atende a uma unidade e a um PR por vez.
O pedido de status, a revisão documental e a confirmação de merge não iniciam
a próxima unidade. A autorização para implementar não implica publicar ou
fazer merge. Respeite autorizações já dadas para a unidade.

## Antes de editar

1. Identifique a unidade pelo código `UI-*`. Confira no GitHub a `main`,
   o PR anterior, o SHA final do PR, o merge, o CI e possíveis PRs concorrentes.
   A preparação documental precisa estar integrada para usar as novas fichas.
   Se a unidade já tiver PR, retome a branch existente. Se estiver integrada,
   passe ao [encerramento](#encerramento).
2. Leia [AGENTS.md](../../AGENTS.md), plano, progresso, política de modelo,
   somente a ficha de destino em [tasks/](tasks/) e as evidências pertinentes.
   Compare a base medida com o aplicativo atual. Se o pedido reduzir ou ampliar
   a ficha sem decisão explícita, sinalize a diferença antes de editar.
   Não procure fichas de UI em `docs/maintenance/tasks/`.
3. Atualize `origin/main` com `git fetch origin main`. Confira `git status --short`,
   `git rev-parse HEAD` e `git rev-parse origin/main` contra o GitHub. Para
   iniciar, use uma base limpa em paridade e crie a branch a partir dela.
   Na retomada, preserve o trabalho existente, compare a base com a `main`
   atual e resolva divergências antes de prosseguir. Não descarte edições.
4. Confirme autorização, pré-requisitos e medições exigidas pela ficha.
   Se faltar uma condição, registre a pendência e limite a ação à verificação
   autorizada. Não implemente uma hipótese sem a reprodução exigida.

## Limites e evidências

- Consulte [funcionalidades](../../FUNCIONALIDADES.md), [critérios](../criteria/),
  [decisões](../architecture/decisions.md) e [convenções](../architecture/conventions.md)
  da área. A [rota-design v2](../../.agents/skills/rota-design/SKILL.md) orienta
  a revisão em leitura, começando pelo [celular](../../.agents/skills/rota-design/references/celular.md).
  A execução funcional e a QA autorizadas são atividades separadas dessa leitura.
- Preserve URLs, histórico, foco, identidade visual, temas, impressão/PDF claro,
  preenchimento manual, rascunhos, recuperação, conta e separação entre dados
  locais e compartilhados. Preserve React, JSONB, RPC versionada, RLS e Realtime.
  Sem Supabase remoto, migrações, subagentes ou nova auditoria arquitetural.
- Use dados fictícios. Registre tema efetivo, largura solicitada e observada,
  altura, dispositivo, meio de interação e resultado. Capture cada estado
  antes de redimensionar. Separe testes automatizados, emulação, inspeção
  visual e aparelho físico. Identifique o que não pôde verificar.
- Guarde em [progress.md](progress.md) as evidências relevantes e o risco
  residual. Não versione informações pessoais, ZIPs, dados brutos ou prompts de conversas.

## Ordem de validação

1. Para alterações funcionais, confira todos os `criteria-scope` afetados.
   Atualize os critérios, escopos e matrizes da área com IDs estáveis.
   Inclua cada ID alterado no nome de um teste novo ou modificado.
   Para código compartilhado, cubra ao menos uma área pertinente.
   Os códigos UX e NOVO-RD identificam evidências, não substituem os IDs AC.
2. Rode os testes direcionados e as verificações da ficha, `npm test` e
   `npm run build`. Revise o diff e execute `git diff --check`.
   Para documentação, confira caminhos, âncoras, cobertura dos IDs e a
   ausência de mudanças funcionais. Faça o commit do escopo autorizado.
3. **Após cada commit ou emenda e antes do push**, atualize `origin/main`,
   confira a paridade da base, `git status --short` e
   `git diff --name-only origin/main...HEAD`. Execute
   `npm run check:criteria -- origin/main`. O verificador lê commits.
   Bloqueie o push em caso de falha ou de “não se aplica” com mudança
   funcional. Registre a dispensa quando o diff for exclusivamente documental.
4. Com autorização para publicar, envie a branch e abra ou atualize o PR
   contra `main`. Acompanhe `CI / quality-gate` no SHA final, incluindo os
   testes com Supabase local descartável. Corrija falhas na mesma branch e
   repita as validações. Aguarde revisão e merge humanos.

## Encerramento

Ao entregar o PR **e novamente ao confirmar o merge**, consulte o GitHub.
Informe PR, SHA final, CI com link, arquivos, validações e pendências.
Após o merge, diferencie o SHA integrado do último commit da branch e
verifique o CI da `main`. Atualize a orientação mesmo sem novo pedido.

1. Cruze o [progresso](progress.md), a ordem do [plano](roadmap.md) e a
   ficha de destino. Na preparação deste ciclo, UI-01 já foi integrada no
   PR #98. A próxima unidade é UI-02, com o escopo completo de sua ficha.
   Nas retomadas, prevalecem os merges e as evidências atuais.
2. Enquanto o PR aguarda merge, condicione o próximo início ao merge e à
   aprovação do CI. Se existir trabalho da próxima unidade, oriente a retomada.
   Se faltar uma condição além do merge pendente, explique o bloqueio e
   forneça um prompt apenas para verificar a pendência, sem pular a unidade.
3. Informe a próxima unidade, pré-requisitos, modelo e raciocínio da
   [linha de destino](model-policy.md). Entregue um prompt completo para
   copiar em uma nova conversa. Preencha os campos abaixo com dados reais,
   inclusive todos os IDs da ficha, e mantenha o último parágrafo.
4. Pare sem executar o prompt. Na última unidade, informe se o merge está
   pendente ou se o ciclo foi concluído e liste os riscos remanescentes.
   Não invente uma próxima unidade.

```text
Projeto Rota — gesse-carlos/travel-planner. Use $refactoring em nova conversa.
Unidade <UI e objetivo completo>. Modelo <modelo>. Raciocínio <esforço>.
Confirme no GitHub <PR anterior, merge, CI e dependências>. Verifique
concorrência e trabalho existente. Se faltar uma condição, informe e pare.
Atualize origin/main e confirme a paridade antes de criar branch ou editar.
Leia AGENTS.md e, em docs/ui-ux/, roadmap.md, progress.md, execution-policy.md,
model-policy.md e <ficha>. Confira evidências, critérios e arquitetura. Use rota-design
v2 em leitura. Execute somente <escopo, IDs, critérios e exclusões>.
Preserve os limites da ficha e não acesse Supabase remoto.
Valide <testes, cenários, larguras e temas>. Registre limites e pendências.
Atualize o progresso, os critérios e os testes com rastreabilidade.
Rode npm test e npm run build. Após cada commit e antes do push,
atualize origin/main, confirme a base e rode npm run check:criteria -- origin/main.
Bloqueie o push se falhar ou indicar “não se aplica” em mudança funcional.
Publique o PR somente com autorização. Acompanhe CI / quality-gate no SHA
final. Deixe o merge para revisão humana.

Ao entregar o PR e ao confirmar o merge, siga o encerramento de
docs/ui-ux/execution-policy.md. Informe a próxima unidade, condições, modelo
e raciocínio de destino. Entregue o prompt completo para nova conversa,
repita nele este parágrafo e pare sem iniciar outra unidade. Se o plano
terminou, informe a conclusão e as pendências.
```
