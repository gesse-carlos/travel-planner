# Progresso da implementação de UI/UX

[Plano e fichas](roadmap.md) · [Política de execução](execution-policy.md) · [Memória das auditorias](README.md)

**Três das cinco unidades foram integradas.** A [rodada de investigações](https://github.com/gesse-carlos/travel-planner/pull/97)
examinou 16 itens, alguns parcialmente. A contagem abaixo acompanha entregas
no GitHub. O CI e as verificações em dispositivos reais têm alcances diferentes.

| Unidade | Estado registrado | Evidência ou próximo passo |
| --- | --- | --- |
| [UI-01](tasks/UI-01.md) | Integrada com pendências de validação | [PR #98](https://github.com/gesse-carlos/travel-planner/pull/98) · salvamento e erros recuperáveis |
| [UI-02](tasks/UI-02.md) | Integrada com pendências de validação | [PR #100](https://github.com/gesse-carlos/travel-planner/pull/100) · calendário, navegação, abas e checklist |
| [UI-03](tasks/UI-03.md) | Integrada | [PR #101](https://github.com/gesse-carlos/travel-planner/pull/101) · merge `d36e129` · quality-gate após merge aprovado |
| [UI-04](tasks/UI-04.md) | PR aberto; aguarda merge | [PR #102](https://github.com/gesse-carlos/travel-planner/pull/102) · SHA `bc37156` · quality-gate aprovado; pendem validações reais |
| [UI-05](tasks/UI-05.md) | Condicionada a novas medições | Conferir contraste, foco com seleção e equivalência da legenda de progresso. |

## UI-04 — PR aberto

Base de trabalho: `origin/main` em `d36e129` (merge humano do PR #101), com
paridade confirmada antes da edição. Não havia branch, PR aberto ou commit
parcial concorrente da UI-04 no GitHub. O escopo desta execução é somente
UX-09, UX-10, UX-11 e UX-12, preservando os critérios e unidades anteriores;
nenhum candidato NOVO-RD foi promovido.

Foram ajustados os nomes longos em cabeçalho, seletor de viagem, breadcrumb,
listas, histórico e gerenciamento de viagens para quebra legível sem depender
de hover; a tabela de orçamento continua com rolagem regional; filtros de
Transportes podem ser combinados, removidos individualmente ou limpos; e a
transição móvel 780 → 781 → 780 fecha/restaura o estado inerte e devolve o foco
ao acionador. URLs, histórico, temas, impressão/PDF, rascunhos, dados locais,
conta, compartilhamento, JSONB, RPC, RLS e Realtime não foram alterados.
Critérios, escopos e matrizes afetados foram atualizados, e os testes novos ou
modificados incluem os IDs correspondentes.

Validação automatizada local: testes direcionados da UI-04 (4 arquivos, 8 testes),
suíte completa (51 arquivos, 314 testes), build Vite (157 módulos), `git diff
--check` e `npm run check:criteria -- origin/main` passaram. A medição
observada no navegador local foi `innerWidth=1180`, `visualViewport.width=1165`,
`documentElement.clientWidth=1165`, `scrollWidth=1165`, sem overflow global,
nos temas claro e escuro. A transição de tema e o contrato de foco foram
cobertos separadamente; a verificação visual exata em 320, 390, 780, 781 e
1280 px, impressão/PDF, emulação dedicada, aparelho físico, teclado virtual e
tecnologia assistiva real permanecem pendentes e não serão inferidos a partir
da janela de 1180 px ou de testes DOM.

O [PR #102](https://github.com/gesse-carlos/travel-planner/pull/102) foi
publicado contra `main` no SHA `bc37156`. O quality-gate do PR passou no
[run #222](https://github.com/gesse-carlos/travel-planner/actions/runs/53224952602),
incluindo critérios, testes, build e integração local isolada; o preview do
Vercel está pronto. O PR permanece aberto e não foi mergeado.

## UI-03 integrada

Base de trabalho: `origin/main` em `d36e129` (merge humano do PR #101), com
paridade confirmada no início da UI-04. O escopo da UI-03 foi somente UX-05,
UX-06, UX-07, NOVO-RD-01 e NOVO-RD-03; os candidatos NOVO-RD continuam
provisórios e não foram promovidos a IDs oficiais.

Foram ajustados alvos compactos, formulários móveis, rolagem até erro/último
campo e ações, foco no diálogo ativo, fechamento por Escape/clique externo e
retorno ao gatilho em histórico e participantes. URLs, histórico, temas,
impressão/PDF, rascunhos, dados locais, conta, compartilhamento, JSONB, RPC,
RLS e Realtime não foram alterados. Os critérios e matrizes afetados foram
atualizados, e os testes novos/modificados incluem os IDs correspondentes.

Validação automatizada: testes direcionados (4 arquivos, 21 testes), suíte
completa (`npm test`: 50 arquivos, 310 testes), build Vite (157 módulos) e
`git diff --check` aprovados. No navegador local, a janela observada foi
`innerWidth=1180`, `innerHeight=757`, sem overflow global (`scrollWidth=1165`),
com o diálogo de edição (`input` de 42 px e 12 px nesta largura), retorno de
foco por Escape e alternância funcional para o tema escuro.

O [PR #101](https://github.com/gesse-carlos/travel-planner/pull/101) foi
integrado em `main` no merge `d36e129`; o quality-gate da cabeça e da base
integrada passou. Pendências de evidência: as larguras efetivas exatas de
320, 390 e 1280 px, emulação dedicada, visualização de impressão/PDF, aparelho
físico, teclado virtual e tecnologia assistiva real não foram validadas na
execução da UI-03 e precisam ser conferidas separadamente. A inspeção de
navegador em 1180 px e os testes de DOM não substituem essas verificações.

## UI-02 integrada

Base de trabalho: `origin/main` em `c8398b2` (merge do PR #99), na branch
`ui-02-calendario-navegacao-abas-checklist`, entregue no [PR #100](https://github.com/gesse-carlos/travel-planner/pull/100).
O `quality-gate` passou no [SHA `bd7a5b9`](https://github.com/gesse-carlos/travel-planner/actions/runs/53215551435/job/164794022626).
Não havia branch, PR aberto ou
commit parcial concorrente da UI-02 no GitHub; o checkout local estava limpo
antes da criação da branch.

Escopo implementado nesta execução: UX-03 / AC-ROTEIRO-01 (nome acessível
com data completa, seleção e quantidade de atividades no calendário, inclusive
ao trocar mês); UX-04 / AC-NAV-02 (`aria-current="page"` no item ativo do
menu); NOVO-RD-02 / AC-TRANSPORTE-03 (tabs e painéis associados, uma tab na
ordem de Tab, setas, Home, End e clique); UX-08 / AC-CHECKLIST-01 (caixa,
edição e remoção estruturalmente independentes, com nomes acessíveis).
NOVO-RD-02 continua candidato provisório e não foi promovido a ID oficial.

Validação automatizada até aqui: testes direcionados da UI-02 (9 aprovados),
`src/App.test.jsx` (93 aprovados), suíte completa (50 arquivos, 307 testes),
build Vite (157 módulos) e `git diff --check` aprovados. A inspeção no
navegador local observou `innerWidth=1180`, `innerHeight=757`, sem overflow
global (`scrollWidth=1165`), os nomes completos do calendário, os vínculos
`aria-controls`/`aria-labelledby` das tabs e a troca por seta; o tema escuro
foi alternado e permaneceu funcional. A impressão não foi alterada: o CSS e
o documento próprio de impressão permanecem fora do escopo funcional.

Pendências de evidência: não há aparelho físico nem tecnologia assistiva real
nesta execução. As larguras exatas de 320, 390 e 1280 px, a impressão em
visualização do navegador e a leitura com leitor de tela real ainda precisam
ser conferidas separadamente; emulação/DOM não comprova esses cenários. Menu
móvel aberto/fechado, foco e histórico permanecem cobertos pelos testes de
componente, mas a transição visual em navegador real deve ser repetida nas
larguras previstas antes do encerramento.

## UI-01 integrada

O [último commit do PR](https://github.com/gesse-carlos/travel-planner/commit/54a00219ca5a71a06ec88a65236e3faf358cb3f2)
foi `54a0021`. O [merge em main](https://github.com/gesse-carlos/travel-planner/commit/48153ca96ea4dffa599bbbf7e7deecd50b99f691)
foi `48153ca`. O `quality-gate` passou no [PR](https://github.com/gesse-carlos/travel-planner/actions/runs/53182509754/job/164689249879)
e [após o merge](https://github.com/gesse-carlos/travel-planner/actions/runs/53183190634/job/164691384644).

A entrega registrou 303 testes em 49 arquivos, build, rastreabilidade e
verificação visual nos dois temas, com menu aberto e fechado, na transição
780/781 px e em janela da faixa de 1280 px. Permanecem pendentes 320 e 390 px
exatos, aparelho físico, teclado virtual e tecnologia assistiva. Revalidar
os fluxos de salvamento e erro nessas condições quando estiverem disponíveis.
Preservar a distinção entre gravação local e sincronização confirmada.

## Como atualizar

Em cada PR da unidade, registre a base, o escopo realizado, os critérios
afetados, os resultados, as larguras efetivas e as pendências. Diferencie
proposta, PR aberto e merge confirmado. Consulte o GitHub para conhecer o
estado atual, inclusive o último SHA verificado. Informe o merge e o CI no
encerramento e reconcilie este registro na próxima edição autorizada.
PR fechado sem merge não conta como entrega. Uma medição sem necessidade
de mudança deve registrar a decisão e a evidência separadamente.
