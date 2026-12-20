# Rota — planejador colaborativo de viagens

Aplicação responsiva em React + Vite para planejar viagens em português brasileiro. O projeto funciona em modo local sem conta e pode usar Supabase Auth, Postgres e Realtime para uma viagem compartilhada.

## Executar localmente

Requisitos: Node.js 22+ e npm.

```powershell
npm install
npm run dev
```

O Vite informa o endereço local (normalmente `http://localhost:5173`). Para validar a versão de produção:

```powershell
npm run build
npm run preview
```

## Organização do frontend

- `src/main.jsx` inicia o React e carrega os estilos em `src/assets/`.
- `src/App.jsx` reúne o estado da viagem, a sincronização e a navegação; as telas em `src/pages/` recebem os dados e ações necessários.
- `src/components/` contém componentes reutilizáveis, formulários e diálogos de conta e viagem.
- `src/data/` guarda os dados iniciais e as definições compartilhadas de países e navegação; `src/lib/` reúne rotas, regras e integração com Supabase.
- Testes ficam próximos ao código correspondente; os testes de integração estão em `tests/integration/`.

Para acrescentar uma seção, consulte `src/lib/routes.js`, `src/data/navigation.js`, as telas em `src/pages/` e sua composição em `src/App.jsx`. Os estilos permanecem globais em `src/assets/styles.css`.

## Configurar Supabase

1. Crie ou selecione um projeto Supabase. O uso de Auth, banco de dados, tráfego e armazenamento está sujeito aos limites e preços vigentes do projeto; não presuma disponibilidade gratuita permanente.
2. Copie `.env.example` para `.env.local`. A URL do projeto já está preenchida; informe a chave **publishable** obtida no painel Supabase:

   ```dotenv
   VITE_SUPABASE_URL=https://gshiwcqujzsmohdxxyed.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sua_chave_publishable
   ```

   Não use nem exponha uma chave `service_role` no navegador. Arquivos `.env*` locais são ignorados pelo Git, exceto `.env.example`.
3. No painel Supabase, habilite cadastro por email/senha. Configure a confirmação de email e inclua as URLs locais e de produção em **Authentication → URL Configuration** (Site URL e Redirect URLs). O retorno de confirmação usa a URL atual do app; ajuste as URLs permitidas para cada ambiente. A interface exige senha com pelo menos 8 caracteres.
4. Inicie o Vite novamente depois de configurar `.env.local`.

**Estado do projeto Supabase conectado:** a migração `20261219210000_shared_trip_collaboration.sql` já foi aplicada ao projeto `gshiwcqujzsmohdxxyed`; `trips`, `trip_members` e `trip_invitations` existem com RLS, e `trips` está na publicação `supabase_realtime`. Ainda não há dados de viagem no banco. Não reaplique essa migração nesse projeto. Para configurar um projeto novo, aplique-a uma vez — via `supabase db push` com a CLI vinculada ao projeto, ou pelo SQL Editor — e mantenha o arquivo versionado para reproduzir o schema.

As variáveis do `.env.local` são necessárias para que o navegador use esse projeto. A configuração de Auth (provedor de email, confirmação e URLs de retorno permitidas) e a criação/confirmação de contas reais ainda precisam ser feitas no painel antes do fluxo de login e convites funcionar. A aplicação compila, mas a sincronização entre duas contas ainda não foi exercitada com contas de teste. Sem as variáveis, o app permanece no modo local e as alterações ficam apenas no `localStorage` do navegador.

## Testes

`npm test` executa os testes unitários do frontend e do verificador de rastreabilidade em Vitest/JSDOM; `npm run build` valida a compilação de produção. O catálogo [`FUNCIONALIDADES.md`](./FUNCIONALIDADES.md) lista as funcionalidades atuais, critérios de aceite com IDs e sua relação com os testes.

O workflow de pull request aplica a regra: alterações em `src/`, migrations ou Supabase Functions exigem atualização do catálogo e um teste automatizado correspondente a cada ID de critério alterado. O teste precisa incluir o ID no nome do caso. Execute localmente com `npm run check:criteria -- origin/main` (após buscar a branch base). O ruleset ativo da `main` já exige o status `CI / quality-gate`, que só passa quando o verificador de rastreabilidade, testes unitários, build e integração local concluem sem falhas.

Esse check obrigatório bloqueia o **merge** enquanto estiver falhando ou pendente. O GitHub ainda permite que alguém envie uma aprovação de review antes dos testes terminarem; as regras nativas de branch não bloqueiam o botão de aprovação em si.

Os testes de integração exercitam RPC, Postgres e RLS exclusivamente numa instância local descartável. Requerem Docker e a Supabase CLI. Na raiz do projeto:

```powershell
npx supabase start
$env:SUPABASE_TEST_URL = "http://127.0.0.1:54321"
$env:SUPABASE_TEST_ANON_KEY = "<publishable/anon key exibida pelo Supabase local>"
npm run test:integration
npx supabase test db
npx supabase stop --no-backup
```

O arquivo `supabase/config.toml` desativa a confirmação de email apenas na instância local para permitir contas efêmeras de teste. Os testes recusam qualquer endpoint que não seja loopback e usam somente variáveis `SUPABASE_TEST_*`; não leem `.env.local` nem `.env.example`. `supabase start` aplica as migrations somente ao banco local descartável; `supabase test db` executa os testes SQL/pgTAP. Não execute a suíte apontando para um projeto remoto. Sem a CLI/Docker, a integração não pode ser executada; os pré-requisitos são listados aqui e o teste falha com orientação se as variáveis locais não estiverem definidas.

## Contas, viagens e convites

- Crie uma conta com email e senha ou entre com uma conta existente. O Supabase Auth gerencia senha, sessão e tokens; a aplicação não os copia para o estado da viagem.
- Após entrar, crie uma nova viagem vazia ou marque explicitamente **Importar minha cópia local**. A importação leva o conteúdo atual deste navegador — inclusive dados demonstrativos — para a viagem compartilhada. Sem essa escolha, os dados locais não são importados nem sobrescritos.
- O proprietário pode gerar um convite associado ao email da outra pessoa. O app cria um link de uso único, válido por sete dias, para compartilhar manualmente; não há envio automático de email de convite. A pessoa deve criar/usar uma conta com o mesmo email, confirmar o email e abrir o link.
- O proprietário e os membros leem e editam a mesma viagem. Alterações são salvas com atraso curto, e a tabela `trips` transmite atualizações pelo Supabase Realtime.
- Cada gravação usa uma versão esperada. Se outra pessoa salvou primeiro, o app preserva a edição local, oferece baixar uma cópia JSON e pede uma escolha explícita antes de recarregar a versão compartilhada. Falhas de rede também mantêm uma cópia pendente neste navegador.
- O indicador da última alteração abre um histórico paginado com nome, horário e áreas alteradas. Registros só passam a existir após a migration de histórico; não há preenchimento retroativo.
- A viagem selecionada no navegador é lembrada localmente. A cópia local anterior permanece separada e não é substituída ao usar a nuvem.
- “Minhas viagens” permite listar e alternar viagens acessíveis, criar outra, aceitar um convite por token e excluir uma viagem própria após confirmação.

## Modelo de dados e segurança

O schema cria `trips`, `trip_members` e `trip_invitations`. O conteúdo de planejamento que o app já suporta — datas e etapas, atividades, roteiro e notas diárias, hospedagens, transportes, reservas, orçamento, checklists, documentos/links e comentários — é armazenado como um único documento JSONB versionado em `trips.state`. Isso mantém uma fonte compartilhada para as telas atuais; uma evolução para tabelas relacionais menores pode ser feita se houver necessidade de consultas ou relatórios mais complexos.

`trip_members` relaciona contas Auth às viagens e aos papéis de proprietário/membro. Convites armazenam email, validade e hash do token, não o token em texto claro. Funções PostgreSQL `SECURITY DEFINER` verificam identidade e associação para criar/atualizar viagens, gerar e aceitar convites; gravações diretas nas tabelas são revogadas. RLS restringe leituras a membros. A migração habilita Realtime para atualizações da tabela de viagens.

`trip_change_history` registra, na mesma transação de cada atualização aceita,
o autor autenticado, a versão, o horário e nomes de áreas modificadas, sem copiar
os valores do estado. Somente membros podem consultar os registros; clientes não
podem escrevê-los diretamente. Histórico é excluído junto com a viagem.

O banco não deve receber senhas, chaves secretas, números completos de cartão ou credenciais de terceiros. O app guarda links e notas de documentos, mas não envia arquivos para Storage. Preferências puramente locais ficam no navegador. O projeto Supabase, a hospedagem web, email transacional/autenticação e uso de banco/Realtime podem ter custos ou limites próprios; revise as configurações e os termos do provedor.

## Áreas disponíveis

- **Visão geral:** rota, viajantes, datas, agenda, reservas, orçamento e pendências.
- **Cronograma:** destinos e etapas de transporte, datas derivadas, distribuição e realocação explícita dos dias.
- **Lugares e atividades / roteiro diário:** registros por cidade, favoritos, calendário e anotações diárias.
- **Hospedagens, transportes e reservas:** cadastros manuais, status, datas e links.
- **Orçamento:** custos previstos/realizados, moedas originais e conversão somente com taxa informada manualmente.
- **Checklists, documentos e notas:** listas separadas para preparação e bagagem, mais referências e links.
- **PDF:** “Exportar PDF” abre a impressão do navegador; selecione “Salvar como PDF”.
- **Rotas do frontend:** as seções têm URLs diretas (por exemplo, `/cronograma` e `/hospedagens`), compatíveis com voltar/avançar e refresh. O `vercel.json` redireciona caminhos da SPA para `index.html`; isso não cria rotas de API.

Os dados iniciais do Eurotrip 2027 são **demonstrativos**, não são cotações, preços ou reservas verificados.

## Serviços e limites externos

- Não há mapas, geocodificação, cálculo automático de rotas, dados de transporte público nem cotações cambiais conectados. Trechos, distâncias, tempos e valores devem ser inseridos manualmente a partir de fontes confiáveis.
- Para mapas, pode-se integrar Leaflet e dados OpenStreetMap; servidores públicos de tiles ou geocodificação não são ilimitados nem garantidos. Avalie atribuição, termos, privacidade e limites ou hospede os serviços necessários.
- Rotas terrestres exigem um motor aberto auto-hospedado, como Valhalla ou equivalente. Transporte público requer servidor OpenTripPlanner e feeds GTFS disponíveis para a região. Sem essa infraestrutura/dados, o cadastro manual continua disponível.
- Supabase fornece a infraestrutura compartilhada desta configuração; hospedagem de frontend e domínio são separados. Não há garantia de plano gratuito permanente.

## Tecnologias

React 18, Vite 6, CSS responsivo, `@supabase/supabase-js` e History API do navegador. `npm test` executa os testes unitários das rotas. A aplicação não inclui chaves ou credenciais de servidor.
