# Contexto do projeto para agentes

Este arquivo é a entrada curta para agentes que precisam entender e continuar o
Rota sem depender de um modelo ou plataforma específicos. `AGENTS.md` é um
formato amplamente reconhecido, mas nem toda ferramenta o carrega
automaticamente. Ao iniciar em outro agente, peça que leia este arquivo e as
referências relevantes abaixo. Os detalhes completos devem permanecer nas
respectivas fontes do repositório, não duplicados aqui.

## Projeto

Rota é um planejador responsivo de viagens em português brasileiro, feito com
React 18, Vite 6, CSS, `@supabase/supabase-js` e History API. Leaflet e
`iso-3166-1` apoiam mapas e dados geográficos. Pode funcionar localmente, sem
conta, ou usar Supabase para contas e viagens compartilhadas. O produto cobre
visão geral, cronograma, roteiro e lugares, hospedagens, transportes, reservas,
orçamento, checklists, documentos/notas e impressão para PDF pelo navegador.
Os dados iniciais são
demonstrativos; não representam preços ou reservas verificados.

`src/main.jsx` inicializa a aplicação. `src/App.jsx` coordena estado, telas,
navegação, persistência e sincronização. Telas ficam em `src/pages/`,
componentes reutilizáveis em `src/components/`, dados iniciais e de navegação
em `src/data/`, regras e integrações em `src/lib/`, estilos em `src/assets/`,
e a função HTTP de rotas em `api/route-service.js`. A navegação usa caminhos
do navegador; o fallback da SPA está em `vercel.json`.

## Fluxos e dados

- Sem Supabase configurado, o planejamento permanece neste navegador (`localStorage`).
- No modo compartilhado, Supabase Auth identifica a pessoa; Postgres, RLS e
  funções RPC controlam viagens, membros, convites e gravações. O estado de
  planejamento é um documento JSONB versionado por viagem. Conflitos de versão
  preservam a edição local para uma escolha explícita; Supabase Realtime
  transmite atualizações compartilhadas.
- Migrations versionadas em `supabase/migrations/` definem o schema e políticas.
  Elas são aplicadas automaticamente apenas ao Supabase local iniciado para
  desenvolvimento/testes; merge ou deploy da aplicação não aplica migrations
  remotas.
- A busca de lugares e o cálculo de caminhadas passam por
  `api/route-service.js`; dependem de sessão Supabase e de `ORS_API_KEY`
  configurada somente no servidor. Consulte o README para limites, serviços
  externos e privacidade.

## Setup e validação

Requisitos documentados: Node.js 22+ e npm. Na raiz do projeto:

```powershell
npm install
npm run dev
```

Variáveis locais de exemplo estão em `.env.example`; consulte o README para
configuração segura. Não registre arquivos de ambiente locais nem exponha
credenciais privilegiadas. A chave ORS é exclusivamente de servidor e nunca
deve usar o prefixo `VITE_`.

Comandos de validação:

```powershell
npm test
npm run build
npm run check:criteria -- origin/main
```

O check de critérios exige a referência Git `origin/main` atualizada. Os testes
de integração (`npm run test:integration` e `npx supabase test db`) requerem
Docker e Supabase CLI local; use somente a instância local descartável e siga
o procedimento do README. Não aponte testes para banco remoto. CI também executa
integração contra Supabase local.

## Critérios e convenções de mudança

Antes de alterar comportamento, localize a área correspondente no índice
[`FUNCIONALIDADES.md`](FUNCIONALIDADES.md) e leia seu documento em
[`docs/criteria/`](docs/criteria/). Atualize os critérios e a matriz de testes
na mesma mudança, mantenha IDs estáveis (ou crie novos) e inclua o ID no nome
do teste relacionado. Se adicionar um arquivo funcional à área, atualize seu
`criteria-scope`. Mudanças compartilhadas devem atualizar pelo menos um
documento de área relevante. O check de critérios valida esses vínculos; não
trate uma falha como mero detalhe documental.

Para migrations, leia [`MIGRATIONS.md`](MIGRATIONS.md) e as instruções do README.
Crie uma nova versão única; não reescreva migrations já distribuídas nem
presuma que o estado do banco remoto corresponde ao Git. Não acesse ou altere
bancos remotos sem pedido e autorização explícitos. Ao não conseguir verificar
um detalhe, declare a incerteza em vez de inferi-lo.

## Referências canônicas

- [`README.md`](README.md): instalação, funcionalidades, configuração, dados,
  integrações externas, Supabase e testes.
- [`FUNCIONALIDADES.md`](FUNCIONALIDADES.md): índice de critérios de aceite e
  limites do produto; links por área para `docs/criteria/`.
- [`MIGRATIONS.md`](MIGRATIONS.md): inventário, evidências e reconciliação segura
  de migrations; não representa estado remoto verificado.
- [`PROGRESS.md`](PROGRESS.md): histórico/checkpoints, não fonte autoritativa
  para estado atual de branches, PRs ou serviços.
- [`.github/copilot-instructions.md`](.github/copilot-instructions.md):
  instrução adicional específica do repositório para Copilot, inclusive base
  `main` para PRs; não substitui este contexto nos demais agentes.

Mantenha este guia como índice conciso: altere-o quando arquitetura, setup,
fluxos ou referências principais mudarem; atualize detalhes na fonte canônica
correspondente. Revise links relativos e execute os comandos de validação
pertinentes após mudanças. Não inclua segredos, dados de usuário ou estado de
infraestrutura que não tenha sido confirmado.
