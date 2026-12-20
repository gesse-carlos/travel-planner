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

## Mapas e percursos a pé

Em **Transportes → Deslocamentos locais**, ative a busca externa no formulário e selecione origem, destino e até 48 paradas intermediárias em ordem. Ao abrir o mapa de um deslocamento **A pé** com todos os pontos localizados, o percurso é calculado automaticamente usando a geometria retornada pelo openrouteservice. A distância e a duração são estimativas do serviço, não incluem paradas e não alteram os valores manuais nem o orçamento. Outros meios não têm cálculo automático. Os pontos, coordenadas e último percurso calculado são armazenados no mesmo estado da viagem; alterações nos pontos ou na modalidade invalidam o percurso anterior. Registros antigos ou manuais sem coordenadas podem ser editados para selecionar os lugares.

O mapa usa tiles públicos do [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) com atribuição, sem pré-download. Eles são fornecidos em regime best-effort, sem garantia de disponibilidade; respeite cache, Referer e política do serviço. Ao abrir o mapa, o provedor recebe IP e área visualizada; quando ativada, a busca envia texto ao [openrouteservice](https://openrouteservice.org/), que também recebe as coordenadas para calcular rotas. Não envie locais confidenciais. O Nominatim público não é utilizado: sua [política](https://operations.osmfoundation.org/policies/nominatim/) limita o uso agregado e proíbe autocomplete.

Para habilitar busca e roteamento, configure `ORS_API_KEY` **somente no servidor** Vercel, além de `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` no ambiente da função. A função `/api/route-service` exige uma sessão Supabase válida e usa somente os endpoints de geocodificação e caminhada do openrouteservice. Nunca exponha a chave ORS com prefixo `VITE_`. O acesso de convidados não calcula rotas; o Vite isolado não executa funções Vercel, portanto use um ambiente que execute a função para testar o fluxo completo. Sem configuração, o app informa o erro e mantém os registros manuais utilizáveis.

O serviço hospedado limita rotas a [50 pontos](https://giscience.github.io/openrouteservice/hosted-api-restrictions), além de cotas e termos conforme o plano. Antes de disponibilizar a função, configure limites de requisições e monitoramento no ambiente de hospedagem: autenticação não substitui rate limiting e a função não implementa limite distribuído. Revise as políticas, cotas e privacidade do provedor; para escala, considere instâncias próprias ou um provedor contratado.

## Configurar Supabase

1. Para desenvolvimento, inicie o Supabase local conforme a seção de testes. O uso de projetos hospedados está sujeito aos limites e preços vigentes do provedor.
2. Copie `.env.example` para `.env.local` e substitua a URL e a chave pelas credenciais **locais** exibidas por `npx supabase status`:

   ```dotenv
   VITE_SUPABASE_URL=http://127.0.0.1:54321
   VITE_SUPABASE_PUBLISHABLE_KEY=sua_chave_local_publishable_ou_anon
   ```

   Não use nem exponha uma chave `service_role` no navegador. Arquivos `.env*` locais são ignorados pelo Git, exceto `.env.example`.
3. O `supabase/config.toml` já habilita cadastro local por email/senha sem confirmação. Em outros ambientes, configure o provedor, a confirmação e as URLs de retorno apropriadas. A interface exige senha com pelo menos 8 caracteres.
4. Inicie o Vite novamente depois de configurar `.env.local`.

O estado de qualquer projeto remoto não foi verificado. Sem as variáveis, o app permanece no modo local e as alterações ficam apenas no `localStorage` do navegador.

### Migrations e schema cache

Consulte [Histórico de migrations](./MIGRATIONS.md) para a cronologia, o SQL manual anterior de participantes e a reconciliação segura entre arquivos, ledger e schema.

Em uma instância local nova, `npx supabase start` aplica as migrations de `supabase/migrations` em ordem crescente de versão:

1. `20261219210000_shared_trip_collaboration.sql`: viagens, membros e convites.
2. `20261219213000_delete_shared_trip.sql`: exclusão de viagem.
3. `20261219220000_trip_change_history.sql`: histórico; depende de viagens e membros.
4. `20261219230000_profile_icons.sql`: `user_profiles`; depende de membros.
5. `20261220000000_profile_photos.sql`: `photo_path`, bucket e políticas; depende de `user_profiles`.
6. `20261220010000_profile_display_names.sql`: nome de exibição e autoria no histórico; depende de perfis e histórico.
7. `20261220020000_trip_participants.sql`: consulta autorizada aos participantes e seus nomes/ícones; depende das migrations anteriores.
8. `20261220030000_trip_icons.sql`: imagem privada da viagem e política de leitura por membros, gravação pelo proprietário; depende das viagens, membros e Supabase Storage.

Caso uma versão anterior da função de participantes tenha sido aplicada manualmente, a versão 7 a substitui e passa a usar o nome salvo no perfil. Antes de aplicar, confira e reconcilie o histórico de migrations com o schema existente; a versão `20261220010000` pertence ao nome de perfil.

Para recriar um banco **local descartável** depois de alterações, use `npx supabase db reset --local`: isso apaga todos os dados locais e reaplica todas as migrations, em ordem. Nunca use esse procedimento em dados que precisa preservar.

Em outro ambiente, antes de qualquer aplicação, identifique o projeto correto, faça backup e confira o histórico de migrations **e** o schema existente. Aplique somente as versões ausentes, uma vez, na ordem acima, pelo processo de migrations do ambiente; não reaplique cegamente arquivos já executados. Migrations executadas manualmente pelo SQL Editor podem não constar no histórico da CLI: reconcilie o histórico com o schema real antes de usar a CLI, especialmente porque histórico e perfis não são migrations idempotentes. Se houver divergência, investigue antes de prosseguir; não marque uma migration como aplicada sem verificar seus objetos e políticas.

Erros de schema cache para `trip_change_history` ou `user_profiles` podem indicar migrations ausentes ou cache desatualizado. Confirme primeiro a existência das tabelas e das versões; não use atualização do cache como substituto para uma migration ausente. Após aplicar as migrations pendentes, a última emite `NOTIFY pgrst, 'reload schema'`; se necessário, execute esse comando SQL no ambiente alvo após o commit e aguarde o recarregamento, repetindo a consulta. Confira também schema exposto e permissões se o erro persistir. Nenhuma operação remota é executada por estas instruções automaticamente.

### Contrato de fotos de perfil

Se o envio mostrar `Bucket not found`, peça a um administrador para conferir se a URL configurada no aplicativo aponta para o projeto pretendido e verificar nesse projeto a existência do bucket `profile-photos`, o histórico da migration `20261220000000_profile_photos.sql` e seus objetos e políticas. Esse erro não determina por que o bucket falta. Se a migration estiver pendente, o administrador deve aplicá-la pelo processo de migrations do ambiente, após as verificações e backup descritos acima; se constar como aplicada mas o bucket ou políticas estiverem ausentes, investigue a divergência antes de qualquer reparo. O deploy do frontend não aplica migrations. Não crie o bucket pelo navegador nem exponha credenciais privilegiadas. Nenhuma migration remota é aplicada automaticamente.

O bucket **`profile-photos`** é público para download/exibição por URL, inclusive sem autenticação; não armazene fotos privadas. Listagem e upload, update e delete via Storage exigem autenticação e são limitados à pasta do próprio usuário. O caminho exato é `<auth.uid()>/<uuid-v4>.<extensão>`, com UUIDs minúsculos e extensão `jpg`, `png` ou `webp`, sem subpastas. Gere um novo UUID v4 aleatório (por exemplo `crypto.randomUUID()`) para cada nova foto, evitando sobrescrita e cache de URL. Envie `Content-Type` respectivamente `image/jpeg`, `image/png` ou `image/webp`; limite por arquivo: **2.097.152 bytes (2 MiB)**. O limite e a lista MIME são impostos pelo Storage; MIME informado não garante que o conteúdo seja uma imagem válida.

Após upload bem-sucedido, o cliente salva `upsert({ user_id, icon: null, photo_path })` em `user_profiles`, usando o caminho relativo, não a URL. A constraint aceita `null` ou esse caminho exato com prefixo igual a `user_id`; não verifica se o objeto existe nem se sua extensão corresponde ao MIME. A URL pública é obtida com `supabase.storage.from('profile-photos').getPublicUrl(photo_path)`. Se o salvamento falhar, o cliente tenta remover o novo arquivo e informa eventual falha nessa limpeza. RLS de `user_profiles` continua limitando quem pode ler o caminho, mas qualquer pessoa com a URL pode baixar a imagem. Fotos substituídas ou removidas do perfil permanecem no Storage e acessíveis pelo link; a aplicação não as exclui automaticamente. Também não há exclusão automática quando a conta é excluída: é necessária limpeza pelo dono antes da exclusão da conta ou por processo administrativo separado.

O nome de exibição é opcional e segue a visibilidade e as permissões do perfil. Novas alterações usam o nome salvo; ao definir um nome, registros anteriores com autor identificado e fallback de nome são preenchidos. Registros já nomeados ou sem autor não são reatribuídos.

### Contrato de ícones de viagem

Imagens de viagem ficam no bucket privado **`trip-icons`**, com até 2 MiB e MIME `image/jpeg`, `image/png` ou `image/webp`. O caminho é `<trip-id>/<uuid-v4>.<extensão>`; integrantes autorizados podem gerar URLs assinadas para leitura, mas somente o proprietário pode enviar, trocar ou remover a imagem. Cada envio usa um UUID novo e a aplicação atualiza o caminho da viagem com controle de versão; ao trocar ou remover a imagem, tenta excluir o arquivo anterior. A URL assinada expira e é renovada ao atualizar ou reabrir a viagem. A migration só é aplicada automaticamente em um Supabase local novo, não em ambientes remotos.

## Testes

`npm test` executa os testes unitários do frontend e do verificador de rastreabilidade em Vitest/JSDOM; `npm run build` valida a compilação de produção. [`FUNCIONALIDADES.md`](./FUNCIONALIDADES.md) é o índice dos critérios modulares em `docs/criteria/`, organizados por área. Ao implementar uma funcionalidade, atualize o documento da área, preserve/crie IDs estáveis, mantenha ali o mapeamento para testes e inclua o ID no nome do teste novo ou alterado. Se a implementação usar um novo arquivo funcional, acrescente o caminho ao `criteria-scope` da área; edições de uma área existente não exigem alterar o índice global.

O workflow de pull request aplica a regra: alterações em `src/`, migrations ou Supabase Functions exigem atualização dos critérios da área correspondente e um teste automatizado correspondente a cada ID de critério alterado. O gate valida os documentos e seus links no índice, os escopos dos arquivos funcionais e os IDs nos nomes dos testes; documentação ausente ou malformada reprova. Execute localmente com `npm run check:criteria -- origin/main` (após buscar a branch base). O ruleset ativo da `main` já exige o status `CI / quality-gate`, que só passa quando o verificador de rastreabilidade, testes unitários, build e integração local concluem sem falhas.

Esse check obrigatório bloqueia o **merge** enquanto estiver falhando ou pendente. O GitHub ainda permite que alguém envie uma aprovação de review antes dos testes terminarem; as regras nativas de branch não bloqueiam o botão de aprovação em si.

Os testes de integração exercitam RPC, Postgres, schema cache e Storage/RLS exclusivamente numa instância local descartável. Requerem Docker e a Supabase CLI. Na raiz do projeto:

```powershell
npx supabase start
# Opcional: recriar banco local descartável e reaplicar todas as migrations
npx supabase db reset --local
$env:SUPABASE_TEST_URL = "http://127.0.0.1:54321"
$env:SUPABASE_TEST_ANON_KEY = "<publishable/anon key exibida pelo Supabase local>"
npm run test:integration
npx supabase test db
npx supabase stop --no-backup
```

O arquivo `supabase/config.toml` desativa a confirmação de email apenas na instância local para permitir contas efêmeras de teste. Os testes recusam qualquer endpoint que não seja loopback e usam somente variáveis `SUPABASE_TEST_*`; não leem `.env.local` nem `.env.example`. `supabase start` aplica as migrations somente ao banco local descartável; `supabase test db` executa os testes SQL/pgTAP. A suíte cria contas de teste, que permanecem até o reset local. Não execute a suíte apontando para um projeto remoto. Sem a CLI/Docker, a integração não pode ser executada; os pré-requisitos são listados aqui e o teste falha com orientação se as variáveis locais não estiverem definidas.

## Contas, viagens e convites

- Crie uma conta com email e senha ou entre com uma conta existente. O Supabase Auth gerencia senha, sessão e tokens; a aplicação não os copia para o estado da viagem.
- Após entrar, crie uma nova viagem vazia ou marque explicitamente **Importar minha cópia local**. A importação leva o conteúdo atual deste navegador — inclusive dados demonstrativos — para a viagem compartilhada. Sem essa escolha, os dados locais não são importados nem sobrescritos.
- O proprietário pode gerar um convite associado ao email da outra pessoa. O app cria um link de uso único, válido por sete dias, para compartilhar manualmente; não há envio automático de email de convite. A pessoa deve criar/usar uma conta com o mesmo email, confirmar o email e abrir o link.
- O proprietário e os membros leem e editam a mesma viagem. Alterações são salvas com atraso curto, e a tabela `trips` transmite atualizações pelo Supabase Realtime.
- Cada gravação usa uma versão esperada. Se outra pessoa salvou primeiro, o app preserva a edição local, oferece baixar uma cópia JSON e pede uma escolha explícita antes de recarregar a versão compartilhada. Falhas de rede também mantêm uma cópia pendente neste navegador.
- O indicador da última alteração abre um histórico paginado com nome, horário e áreas alteradas. Registros só passam a existir após a migration de histórico; não há preenchimento retroativo.
- O contador de viajantes compartilhados lista os membros efetivos (não convites pendentes), com nome de perfil disponível e ícone ou foto. A lista é restrita a membros; perfis ou nomes ausentes usam fallback.
- A viagem selecionada no navegador é lembrada localmente. A cópia local anterior permanece separada e não é substituída ao usar a nuvem.
- “Minhas viagens” permite listar e alternar viagens acessíveis, criar outra, aceitar um convite por token e excluir uma viagem própria após confirmação.

## Modelo de dados e segurança

O schema cria `trips`, `trip_members` e `trip_invitations`. O conteúdo de planejamento que o app já suporta — datas e etapas, atividades, roteiro e notas diárias, hospedagens, transportes, reservas, orçamento, checklists, documentos/links e comentários — é armazenado como um único documento JSONB versionado em `trips.state`. Isso mantém uma fonte compartilhada para as telas atuais; uma evolução para tabelas relacionais menores pode ser feita se houver necessidade de consultas ou relatórios mais complexos.

`trip_members` relaciona contas Auth às viagens e aos papéis de proprietário/membro. Convites armazenam email, validade e hash do token, não o token em texto claro. Funções PostgreSQL `SECURITY DEFINER` verificam identidade e associação para criar/atualizar viagens, gerar e aceitar convites; gravações diretas nas tabelas são revogadas. RLS restringe leituras a membros. A migração habilita Realtime para atualizações da tabela de viagens.

`trip_change_history` registra, na mesma transação de cada atualização aceita,
o autor autenticado, a versão, o horário e nomes de áreas modificadas, sem copiar
os valores do estado. Somente membros podem consultar os registros; clientes não
podem escrevê-los diretamente. Histórico é excluído junto com a viagem.

O banco não deve receber senhas, chaves secretas, números completos de cartão ou credenciais de terceiros. O app guarda links e notas de documentos; o bucket de fotos é exclusivamente para imagens públicas de perfil. Preferências puramente locais ficam no navegador. O projeto Supabase, a hospedagem web, email transacional/autenticação e uso de banco/Realtime podem ter custos ou limites próprios; revise as configurações e os termos do provedor.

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
