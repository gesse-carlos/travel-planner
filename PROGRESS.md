# Progresso do Rota

## Diálogos próprios — 20/12/2026

Confirmações de remoção, viagem, conta, sincronização e hospedagem usam modal acessível; editar checklist também usa modal. A remoção de etapa mantém o aviso sobre registros relacionados e alterações concorrentes são bloqueadas para revisão (**AC-DIALOGO-01**). `npm test` (129 testes) e `npm run build` aprovados. Prévia local do diálogo verificada visualmente nos temas claro e escuro; validação visual móvel não realizada. A impressão continua sendo um diálogo do navegador. Nenhum serviço de produção foi acessado.

## Modal de tarefas do checklist — 20/12/2026

Adicionar tarefas usa um modal com os estilos existentes, valida nome vazio e preserva a lista de destino. O diálogo oferece foco inicial, navegação por teclado, Escape e retorno do foco (**AC-CHECKLIST-02**). `npm test` (124 testes) e `npm run build` aprovados; verificação visual em telas e temas não realizada. Nenhum serviço de produção foi acessado.

## Breadcrumb da viagem — 20/12/2026

O nome da viagem no breadcrumb leva à visão geral da seleção atual, inclusive pelo teclado; na própria visão geral não é um link. O nome permanece disponível em telas móveis e “Minhas viagens” mantém sua ação (**AC-NAV-05**). `npm test` (114 testes) e `npm run build` aprovados; verificação visual em telas e temas não realizada.

## Check-out por destino — 20/12/2026

Destinos podem ter check-out independente da contagem de dias; sem valor salvo,
o dia seguinte ao fim continua sendo usado. A comparação de hospedagens usa o
check-out e o local da etapa correspondente, sem alterar reservas automaticamente.
Reprogramações deslocam o check-out explícito junto ao fim da etapa
(**AC-CRONO-08**). Validação: `npm test` (112 testes) e `npm run build`
aprovados; nenhum serviço de produção foi acessado.

## Comparação de cidades no cronograma — 20/12/2026

A associação entre a cidade da hospedagem e a etapa agora ignora espaços em branco Unicode nas extremidades, preserva a comparação sem distinção de caixa e se aplica a dados legados sem regravá-los. A lógica compartilhada mantém consistentes os conflitos, os vínculos de hospedagem, o resumo e os registros relacionados; cidades distintas e conflitos reais de datas continuam sendo apontados (**AC-HOSPEDAGEM-03**). Validação local: `npm test` (112 testes em 17 arquivos) e `npm run build` aprovados. Nenhum dado de produção foi consultado ou alterado; a mudança segue para revisão em PR independente para `main`, sem merge.

## Perfil visível em telas baixas — 20/12/2026

A barra lateral usa a altura dinâmica da janela; perfil e seletor de viagem
permanecem no alto, e somente a lista de navegação rola, inclusive no menu móvel.
O critério **AC-NAV-04** cobre a estrutura, ações do menu e o contrato de rolagem.
Capturas no navegador em tema claro e escuro, a 1280 × 720 e com a barra lateral
reduzida para 560 px, confirmam o perfil fixo e o acesso ao último item da
navegação por rolagem independente. `npm test` (102 testes) e `npm run build`
aprovados; navegação móvel também é coberta pelo teste de abrir, selecionar e
fechar o menu.

## Participantes da viagem — 20/12/2026

O contador compartilhado consulta membros efetivos, incluindo proprietário, em vez da lista de viajantes do estado de planejamento. Um popover lista nomes e ícones ou fotos, com fallback para perfis ausentes e erro recuperável; o modo local mantém sua lista própria. A nova RPC limita o acesso a membros e exige a migration correspondente.

Após integrar a main, a migration de participantes passou para a versão `20261220020000` para não colidir com a migration de nome de perfil; a função atualizada prioriza esse nome e pode substituir a versão anterior.

Testes unitários e build executados; a integração local não foi executada por ausência de Docker e Supabase CLI. Nenhum ambiente remoto foi usado.

## Nome de exibição e histórico — 20/12/2026

O perfil permite salvar ou remover um nome, preservando foto e ícone. Novas alterações usam o nome salvo e registros antigos sem nome são preenchidos apenas quando o autor está identificado (**AC-NOME-01**). Os testes de integração e pgTAP exigem Supabase local descartável com Docker, indisponível neste ambiente; a migration precisa dessa validação antes do merge. Nenhuma alteração remota foi aplicada.

O resumo na navegação usa o nome salvo, com fallback quando ausente, e o formulário de perfil apresenta campo de nome e seletor de foto acessível em português (**AC-PERFIL-01**).

## Upload de foto — 20/12/2026

O erro `Bucket not found` agora orienta solicitar a um administrador a verificação
do projeto e das migrations no contexto do upload. A migration existente cria o
bucket e suas políticas; o erro não demonstra se ela foi aplicada ou por que o
bucket está ausente. Nenhum projeto remoto foi consultado ou alterado. Se houver
migration pendente, um administrador deve aplicá-la no ambiente correto; veja
as verificações e cuidados no README.

## Erro de carregamento do perfil — 20/12/2026

Falhas de carregamento dos ícones aparecem no diálogo de perfil, com detalhe,
orientação e nova tentativa, em vez de um aviso global. A edição aguarda a
recuperação dos dados para preservar a escolha existente (**AC-SCHEMA-01**).
Validação local: `npm test` (94 testes) e `npm run build` aprovados. Nenhum
serviço ou dado de produção foi acessado ou alterado. Próximo passo: revisão do
PR independente, sem merge automático.

## Paleta do modo escuro — 20/12/2026

O tema escuro usa `#0B110D` no fundo, `#162A2E` nas superfícies e
`#53627A` nos realces; o tema claro e a persistência permanecem os mesmos.
O critério **AC-TEMA-02** cobre os vínculos e o contraste dos textos nos realces.

## Histórico e fotos de perfil — 20/12/2026

O cliente informa quando o schema/cache de histórico ou perfil está ausente,
sem presumir que o histórico esteja vazio. Fotos de perfil JPEG, PNG ou WebP
de até 2 MiB usam Supabase Storage; o usuário pode voltar aos ícones existentes.
As ações do perfil ficam abaixo dos dados, sem sobrepor textos ou quebrá-los.
As migrations devem ser aplicadas em ordem à instância implantada por um
administrador, e o cache da API deve ser atualizado; esta tarefa não acessa
nem modifica produção. Consulte o README para setup, visibilidade pública das
fotos e retenção.

Os testes de integração e pgTAP exigem Supabase local descartável com Docker,
indisponível neste ambiente; as políticas e migrations ainda precisam dessa
validação antes do merge.

## Consolidação para `main` — 20/12/2026

Branch `gesse-carlos-persistent-dark-mode-main-pr` criada sobre `main`
(`c287b2e`). O delta líquido desta branch reúne os PRs #15–19, até então
integrados apenas à cadeia de branches de funcionalidades, e o delta completo
do PR #20, integrado à `gesse-carlos-historico-autoria-viagem` (`ee12bcf`),
não à `main`. PR #15 redesenha a impressão da viagem; #16 ajusta saldo e
duração; #17 adiciona tema escuro persistente; #18 registra autoria e
histórico; #19 adiciona ícones de perfil e viagem; #20 corrige a atualização
imediata do cronograma. A comparação usou o estado atual das branches; esta
branch foi criada a partir de `main`, sem reutilizar uma branch de
funcionalidades como base do PR.

O PR consolidado [#21](https://github.com/gesse-carlos/travel-planner/pull/21)
foi integrado à `main`. A gravação descrita na
investigação do PR #20 pode refletir comportamento anterior ao PR #16; a versão
implantada não foi confirmada. Nenhuma migration, serviço ou dado de produção
foi alterado ou consultado nesta tarefa.

Validação local: `npm test` (86 testes aprovados) e `npm run build` aprovados.
`npm run check:criteria -- origin/main` também aprovado.
Os testes de integração Supabase e pgTAP não foram executados porque Docker e
Supabase CLI não estão disponíveis neste ambiente; nenhum endpoint remoto foi
usado.

## Camada de modo escuro

Alternância clara/escura acessível e persistida neste navegador, independente da
viagem; sem escolha salva acompanha a preferência do sistema. O tema cobre a
interface e mantém o documento de impressão claro. Critério rastreável:
**AC-TEMA-01**, com testes em `src/components/ThemeControl.test.jsx`; o recurso
está incluído nesta consolidação para `main`.

Checkpoint para retomar o trabalho após uma pausa. Retrato verificado em
19/12/2026 (horário de Brasília); estados de PRs e sessões podem mudar.
Base definitiva: `main`. Confira o GitHub e o repositório novamente antes de continuar.

## Produto e arquitetura

Rota é um planejador colaborativo de viagens responsivo em português. Inclui
cronograma, roteiro diário, hospedagens, transportes, reservas, orçamento,
checklists, documentos e notas. Dados iniciais de exemplo não são reservas
verificadas. Há modo local no navegador e modo compartilhado opcional.

O frontend usa React, Vite, CSS e History API; `src/App.jsx` concentra estado,
sincronização e composição, com telas em `src/pages`, componentes em
`src/components`, estilos em `src/assets`, dados em `src/data` e utilitários em
`src/lib`. O compartilhamento usa Supabase
Auth, Postgres/RLS e Realtime; o planejamento é um JSONB versionado por viagem,
com membros e convites separados. Migrations e testes locais ficam em `supabase/`
e `tests/`. A exportação abre a impressão do navegador com um documento próprio
da viagem; não gera PDF no servidor.
Consulte `README.md` para configuração e `FUNCIONALIDADES.md` para critérios.

## Trabalho integrado e pendente

Estado confirmado em 20/12/2026. PRs já integrados à `main`:

| PR | Estado | Resultado |
| --- | --- | --- |
| [#1](https://github.com/gesse-carlos/travel-planner/pull/1) | Integrado | App responsivo inicial. |
| [#2](https://github.com/gesse-carlos/travel-planner/pull/2) | Integrado | Tipografia e leitura em dispositivos móveis. |
| [#3](https://github.com/gesse-carlos/travel-planner/pull/3) | Integrado | Colaboração Supabase e rotas do frontend. |
| [#4](https://github.com/gesse-carlos/travel-planner/pull/4) | Integrado | Correções no cronograma e salvamento assíncrono. |
| [#5](https://github.com/gesse-carlos/travel-planner/pull/5) | Integrado | Atualização do resumo de hospedagens. |
| [#6](https://github.com/gesse-carlos/travel-planner/pull/6) | Integrado | Gestão de viagens compartilhadas e exclusão pelo proprietário. |
| [#7](https://github.com/gesse-carlos/travel-planner/pull/7) | Integrado | Critérios de aceite e verificação de qualidade. |
| [#8](https://github.com/gesse-carlos/travel-planner/pull/8) | Integrado | Datas próprias e ordenação do cronograma, com datas de voos separadas. |
| #9 | Integrado | Arquitetura frontend em telas e componentes. |
| #10–12 | Sem delta pendente | Nenhuma diferença restante contra `main`. |
| #13 | Integrado | Consistência de datas do cronograma. |
| #14 | Integrado | Etapa de bate-volta. |

Os PRs #15–19 foram integrados na cadeia de branches de funcionalidades, não na
`main`; o PR #20 foi integrado a essa cadeia após o PR #19. O delta combinado
foi integrado à `main` pelo PR [#21](https://github.com/gesse-carlos/travel-planner/pull/21).

## Camadas planejadas e estado atual

Ordem sugerida, não dependência obrigatória. Os estados abaixo refletem a
verificação de 20/12/2026.

| Ordem | Item solicitado | Estado atual |
| --- | --- | --- |
| 1 | Corrigir participantes: a interface indica 0 apesar do relato de 2 usuários. Investigar dados e permissões antes de corrigir. | Pendente; relato não reproduzido aqui |
| 2 | Ícones de país nas hospedagens no lugar da cama. | Integrado à `main` via PR #11 |
| 3 | Favicon com o R do dashboard e título da aba refletindo a rota. | Integrado à `main` via PR #12 |
| 4 | Ícones de perfil e de viagem. | Incluído na consolidação para `main` |
| 5 | PDF com layout de documento, sem inputs de edição. | Incluído na consolidação para `main` |
| 6 | Arquitetura e pastas acessíveis a desenvolvedores: components, pages, assets etc. | Integrado à `main` via PR #9 |
| 7 | Dark mode. | Incluído na consolidação para `main` |
| 8 | Último usuário que alterou, clicável para resumo em popup e histórico consultável. | Incluído na consolidação para `main` |

## Validação e retomada

O catálogo de critérios e testes acompanha alterações funcionais. Com dependências
instaladas, execute `npm test`, `npm run build` e, para mudanças funcionais,
`npm run check:criteria -- origin/main`. Integração de Supabase/Postgres/RPC/RLS
exige Docker, Supabase CLI e instância local descartável; siga o README e nunca
aponte a suíte de integração para produção. Nesta camada documental não foram
exercitados fluxos reais com duas contas nem serviços externos; a configuração e
o estado atuais desses serviços não foram verificados.

Próximo passo desta sequência: revisar a consolidação de PRs #15–20 contra
`main`; não confirmar implantação nem aplicar migrations em serviços remotos.

## Camada de arquitetura — 19/12/2026

Branch `gesse-carlos-refatorar-arquitetura-frontend`, baseada no PR
[#9](https://github.com/gesse-carlos/travel-planner/pull/9)
(`gesse-carlos-registro-progresso-rota`); PR #10 foi integrado ao #9 e o #9 à
`main`. A interface foi
separada em telas e componentes, preservando o estado central e os fluxos de
sincronização. Dados iniciais, utilitários e estilos têm locais identificáveis;
o README explica onde continuar o desenvolvimento.

Validação local: `npm test` (48 testes aprovados), `npm run build` e
`npm run check:criteria -- origin/gesse-carlos-registro-progresso-rota` aprovados.
Os testes de integração Supabase/Postgres não foram executados: Docker não está
disponível neste ambiente; nenhum serviço de produção foi utilizado.

## Camada de bandeiras nas hospedagens — 19/12/2026

Branch `gesse-carlos-bandeiras-hospedagens`, baseada na branch do PR #10; PR #11
foi integrado ao #10 e à `main`. Cartões e resumo de hospedagens exibem a
bandeira do país informado ou do destino inequívoco; localização desconhecida,
ambígua ou sem bandeira suportada usa ícone neutro.

Validação local: `npm test` (50 testes aprovados), `npm run build` e
`npm run check:criteria -- origin/gesse-carlos-refatorar-arquitetura-frontend`
aprovados.
Não foram alterados nem acessados serviços ou dados de produção. Próximo passo:
revisar e integrar as camadas na ordem do stack, sem merge automático.

## Camada de favicon e títulos — 19/12/2026

Branch `gesse-carlos-favicon-titulos-por-rota`, baseada na branch do PR #11; PR
#12 foi integrado ao #11 e à `main`. A marca e o favicon compartilham o mesmo
símbolo, e o título da aba acompanha a seção inclusive no acesso direto e no
histórico, com fallback para a visão geral.

Validação local: `npm test` (54 testes aprovados), `npm run build` e
`npm run check:criteria -- origin/gesse-carlos-bandeiras-hospedagens` aprovados.
Não houve alterações em serviços ou dados de produção. Próximo passo: revisar
esta camada e integrar os PRs na ordem do stack, sem merge automático.

## Camada de consistência de datas — 19/12/2026

Branch `gesse-carlos-sincronizar-datas-cronograma`, criada como camada linear
sobre o histórico do PR #12. A cadeia anterior e o PR #13 foram integrados à
`main`. Alocação por etapa, datas e duração total
estão alinhadas; a semântica de chegada de voo no dia seguinte para voo alocado
por um dia foi preservada; etapas consecutivas são movidas ao redimensionar uma
etapa e lacunas de datas explícitas são mantidas. Início move as datas sem mudar
a duração; duração e data final seguem o intervalo geral inclusivo. Valores que
excedem o intervalo visível são recusados.

Critérios: **AC-CRONO-01** e **AC-CRONO-05**, rastreados em
`src/lib/stops.test.js` e `src/App.test.jsx`; os testes cobrem botões +/−,
início, duração, fim, alocação incompatível, etapas explicitamente separadas e
voo de um dia com chegada no dia seguinte. Validação: `npm test` (61 testes),
`npm run build` e `npm run check:criteria -- origin/main` aprovados; testes
focados também aprovados sob `TZ=Pacific/Honolulu`. Nenhum
serviço ou dado de produção foi usado.

## Atualização contínua

Em cada camada, atualize **este mesmo arquivo**, sem rastreadores paralelos:
registre data, resultado e estado de integração, branch/PR, validação realizada
e limitações, além do próximo passo. Reconfirme estados antes de registrá-los;
identifique dúvidas como não verificadas. Não inclua segredos, credenciais,
chaves ou valores sensíveis de configuração.

## Camada de ícones de perfil e viagem — 19/12/2026

Branch `gesse-carlos-icones-perfis-viagens`, sobre
`gesse-carlos-historico-autoria-viagem` (PR #18); integração pendente.
Ícones integrados com prévia são escolhidos por conta ou viagem; dados antigos
mantêm fallback. Perfis aparecem também nas novas notas de seus autores.
Critérios **AC-ICONES-01** e **AC-ICONES-02** são rastreados em testes de
interface e integração local. As escolhas de outros perfis são atualizadas ao
reabrir a viagem ou ao atualizar sua versão.

Validação: `npm test` (82 testes) e `npm run build` aprovados. A migration e
suas políticas RLS foram exercitadas em PostgreSQL local isolado via PGlite;
a suíte completa Supabase não foi executada por ausência de Docker e da CLI.
Nenhum serviço ou dado de produção foi utilizado. Próximo passo: executar a
integração Supabase local e revisar esta camada antes da integração do stack.

## Correção de saldo e digitação — 20/12/2026

Branch `gesse-carlos-corrigir-saldo-atualizacao-imediata`, sobre
`gesse-carlos-historico-autoria-viagem` (PR #18 integrado); esta correção está
pendente de revisão. A data
final acompanha a duração em edição, inclusive valores intermediários menores
que os dias já alocados, identificados como provisórios até a redistribuição.
Cliques rápidos verificam o saldo do estado atual; confirmações validam novamente
os doadores e o total. Valores numéricos inseguros e datas fora do intervalo
suportado são recusados.

Na gravação, duração e alocação aumentam juntas e o saldo não diminui: o
comportamento coincide com o código anterior ao PR #16. A revisão não permite
identificar com certeza a versão implantada na gravação. Os testes do PR #16
teriam detectado o saldo antigo no código testado, mas usavam ambiente local
simulado e não verificavam qual versão estava implantada; na digitação usavam
viagem sem etapas e, na alocação, eventos separados. Não exercitavam valor
parcial abaixo da soma nem cliques agrupados. As três novas regressões específicas
falharam na base anterior à correção desta camada.
Reprodução visual local com dados fictícios: 21→29 dias mostra 24/12 sem
blur, os oito incrementos consomem o saldo e o nono exige realocação.
O ambiente compartilhado da gravação não foi alterado nem reproduzido.

Critério **AC-CRONO-07** em `src/App.test.jsx`. Sobre a base atual:
`npm test` (86 testes), `npm run build` e
`npm run check:criteria -- origin/gesse-carlos-historico-autoria-viagem` aprovados. Nenhum dado ou serviço
de produção foi usado. Próximo passo: revisar o PR e a versão efetivamente
implantada, sem merge automático.

## Camada de autoria e histórico — 19/12/2026

Branch `gesse-carlos-historico-autoria-viagem`, sobre
`gesse-carlos-implementar-modo-escuro` (PR #17); integração pendente. Salvamentos
compartilhados aceitos registram autor, horário e áreas alteradas na mesma
transação, sem copiar valores do planejamento; membros podem consultar o
histórico paginado pelo indicador. Não há histórico retroativo.

Critérios **AC-HIST-01** e **AC-HIST-02**: testes em
`src/components/TripChangeHistory.test.jsx` e
`tests/integration/shared-trips.test.js`. `npm test` aprovou 77 testes e
`npm run build` aprovou. A integração de banco exige Docker e Supabase local
descartável; não foi executada neste ambiente sem essas ferramentas.
Nenhum dado ou serviço de produção foi usado. Próximo passo:
executar a integração local antes de integrar a cadeia, sem merge automático.

## Camada de saldo e atualização do cronograma — 19/12/2026

Branch `gesse-carlos-corrigir-atualizacao-limite-dias`, baseada em
`gesse-carlos-redesenhar-exportacao-pdf` (PR #15); PR #16 aberto, integração pendente.
Alocações agora consomem ou liberam saldo sem alterar a duração da viagem;
excesso exige redistribuição escolhida pelo usuário. A duração válida atualiza
a data final durante a edição, mantendo o foco. Voos e bate-voltas mantêm as
regras existentes.

Critério **AC-CRONO-07**, rastreado em `src/App.test.jsx`: edição sem blur,
saldo, excesso de 300 dias, cancelamento e redistribuição explícita.
Validação local: `npm test` (69 testes), `npm run build` e
`npm run check:criteria -- origin/gesse-carlos-redesenhar-exportacao-pdf`
aprovados. Nenhum
serviço ou dado de produção foi usado. Próximo passo: revisar e integrar esta
camada após o PR #15, sem merge automático.

## Camada de bate-volta — 19/12/2026

Branch `gesse-carlos-adicionar-etapa-bate-volta`, baseada na branch do PR #13,
já integrado à `main`. PR #14 preparado para revisão contra `main`. O novo tipo é criado, exibido
e editado no cronograma, persiste no estado e exige um dia, com ida e retorno
na mesma data; não cria sugestão de hospedagem. Ele ocupa um dia na distribuição
existente e pode compartilhar data com outra etapa. Deslocamentos consecutivos
mantêm ida e retorno no mesmo dia.

Critério **AC-CRONO-06**: `src/App.test.jsx` e `src/lib/stops.test.js`.
Validação local: `npm test` (63 testes) e `npm run build` aprovados. Não houve
acesso ou alteração de serviços ou dados de produção. Próximo passo: revisar
o PR desta camada e integrar a cadeia na ordem, sem merge automático.

## Camada de exportação PDF — 19/12/2026

Branch `gesse-carlos-redesenhar-exportacao-pdf`, sobre
`gesse-carlos-adicionar-etapa-bate-volta`; integração pendente. A impressão
gera um documento próprio da viagem, com etapas e registros em leitura, sem
controles de edição, em qualquer seção. A exportação continua usando o navegador.

Critérios **AC-PDF-01**, **AC-PDF-02** e **AC-PDF-03**: testes em
`src/App.test.jsx` e `src/components/TripPrintDocument.test.jsx`. Validação:
`npm test` (66 testes), `npm run build` e `npm run check:criteria -- origin/main`
aprovados; PDF demonstrativo local gerado pelo Edge e texto extraído conferido.
A paginação final depende do navegador e de suas configurações. Nenhum dado ou
serviço de produção foi usado. Próximo passo: revisar esta camada e integrar a
cadeia na ordem, sem merge automático.
