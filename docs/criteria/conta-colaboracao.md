# Conta e viagem compartilhada — critérios de aceite

<!-- criteria-area: conta-colaboracao -->
<!-- criteria-scope: src/components/AuthPanel.jsx, src/components/InviteDialog.jsx, src/components/ProfileIconDialog.jsx, src/components/TripChangeHistory.jsx, src/components/TripManagerDialog.jsx, src/components/TripParticipants.jsx, src/components/TripWorkspaceSetup.jsx, src/lib/asyncTimer.js, src/lib/profilePhoto.js, src/lib/schemaError.js, src/lib/supabase.js, src/lib/tripManagement.js, src/features/account/hooks/useSession.js, src/features/account/services/, src/features/collaboration/services/, src/trip/storage/sharedTrips.js, src/trip/storage/tripIcons.js, src/trip/storage/realtime.js, supabase/migrations/, supabase/functions/ -->

## Critérios

### Conta e viagem compartilhada

Quando `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` estão configuradas, o app oferece cadastro/login por email e senha via Supabase Auth. Sem conta, é possível continuar apenas neste dispositivo. Uma conta sem viagem pode criar uma viagem vazia ou optar por importar a cópia local (inclusive os dados demonstrativos). Ao sair, alterações pendentes ou conflitos bloqueiam a operação; caso contrário, o app pede confirmação. O login, confirmação de email, redirecionamentos e acesso real dependem de configuração no Supabase.

- **AC-AUTH-01 — Cadastro e acesso local:** o formulário envia cadastro/login ao Supabase Auth, informa que a confirmação de email pode ser necessária e oferece continuar sem conta. **Automatizado:** `src/components/AuthPanel.test.jsx` usa cliente simulado, sem request externo.
- **AC-CLOUD-01 — Criação/importação:** a criação vazia começa sem os registros demonstrativos; a importação só ocorre se escolhida explicitamente e mantém a cópia local separada. **Dependente de Supabase/Auth:** verificar em ambiente de teste local autenticado.
- **AC-CLOUD-03 — Saída segura:** impedir saída enquanto houver gravação pendente ou conflito; quando permitido, confirmar antes de encerrar a sessão. **Verificação manual:** depende de sessão e estado de sincronização.
- **AC-CLOUD-04 — Falha em gravação agendada:** o timer preserva seu identificador cancelável e encaminha falhas do callback ao tratador de erro. **Automatizado:** `src/lib/asyncTimer.test.js`.
### Convites, sincronização e acesso

O proprietário pode criar convite para um email; o link é copiado (ou pode ser copiado manualmente), expira em sete dias, é de uso único e não é enviado automaticamente por email. O convidado precisa usar conta confirmada com o mesmo endereço. Proprietários e membros leem a viagem; a função RPC autoriza gravações com controle otimista de versão. A interface preserva gravação pendente local e sinaliza conflito para que a pessoa baixe a cópia ou recarregue explicitamente. Atualizações remotas usam Supabase Realtime. Esses fluxos dependem de migration, Auth, políticas RLS, RPCs, rede e publicação Realtime configurados.

- **AC-BD-01 — Criação, proprietário e RLS:** viagem criada tem versão inicial e associação de proprietário; usuários não membros não leem a viagem. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-BD-02 — Salvamento e conflito:** somente a versão esperada pode gravar; versão antiga retorna conflito e não substitui estado salvo; escrita direta é negada. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-BD-03 — Convites e associação:** apenas proprietário convida; aceite associa conta confirmada do email convidado; token usado não pode ser reutilizado. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-BD-04 — Validação no banco:** nomes, estado JSON e email do convite inválidos são rejeitados pelas RPCs. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-CLOUD-02 — Recuperação e tempo real na interface:** edição pendente permanece local após erro; conflito requer escolha explícita; atualizações de outro membro são recebidas após assinatura Realtime. **Dependente de Supabase/Auth/Realtime:** verificação ponta a ponta ainda manual.
- **AC-HIST-01 — Autoria e histórico na interface:** a última alteração registrada identifica seu autor; clicar abre histórico ancorado com horário e áreas alteradas, paginação, fallback para nome ausente e erro de leitura recuperável. A ação “Carregar mais” usa o estilo compacto primário da interface. Viagens anteriores à migration não possuem histórico retroativo. **Automatizado:** `src/components/TripChangeHistory.test.jsx`; fluxo visual e Realtime real dependem de validação local integrada.
- **AC-HIST-02 — Registro e acesso ao histórico:** cada salvamento aceito gera, na mesma transação e versão, um registro com autor autenticado, horário e áreas alteradas, sem copiar valores do conteúdo; conflitos não geram eventos. Somente membros leem o histórico e clientes não o escrevem diretamente. **Integração automatizada:** `tests/integration/shared-trips.test.js`; requer Supabase local descartável.
- **AC-SCHEMA-01 — Schema ausente:** falhas de schema/cache no carregamento do histórico ou dos perfis são exibidas no contexto da respectiva funcionalidade, com orientação para o administrador e detalhe do erro, sem aviso global de perfil; é possível tentar novamente. A edição do perfil aguarda a recuperação dos dados. **Automatizado:** `src/components/TripChangeHistory.test.jsx`, `src/IconsIntegration.test.jsx`.
### Gestão de várias viagens

Com Supabase configurado e uma conta autenticada, o botão “Minhas viagens” abre a lista de viagens acessíveis. É possível alternar entre elas sem substituir seus estados, criar outra viagem vazia ou importar explicitamente a cópia local, aceitar convite com token e excluir uma viagem própria após confirmação. Troca, criação e aceite ficam bloqueados enquanto houver gravação pendente ou conflito; exclusão de uma viagem que não está aberta não altera a edição atual.

- **AC-GESTAO-01 — Seleção de viagens:** abrir “Minhas viagens” lista as viagens acessíveis e identifica a aberta; fechar a seleção mantém a viagem atual. **Automatizado:** `src/TripManager.test.jsx`.
- **AC-GESTAO-02 — Alternância sem perda de dados:** abrir outra viagem carrega seus próprios registros; voltar à anterior restaura os registros dela, e alterações pendentes/conflitos bloqueiam a troca. **Automatizado:** `src/TripManager.test.jsx`, `src/lib/tripManagement.test.js` e `tests/integration/shared-trips.test.js`.
- **AC-GESTAO-03 — Criar ou aceitar convite:** criar outra viagem começa vazia por padrão, com importação local somente se escolhida; convite pode ser aceito por token e continua sujeito à identidade/email autorizados. **Automatizado:** `src/TripManager.test.jsx` e `tests/integration/shared-trips.test.js`.
- **AC-GESTAO-04 — Excluir viagem própria:** exclusão exige confirmação; somente o proprietário pode excluir, e o banco rejeita tentativa de membro não proprietário. **Integração automatizada:** `supabase/tests/shared_trip_deletion.test.sql`; a confirmação visual é exercitada em `src/TripManager.test.jsx`.
- **AC-ICONES-03 — Autorização de imagem da viagem:** Storage privado permite leitura somente a membros, e upload, troca e remoção exigem que a conta seja proprietária tanto na política do Storage quanto na RPC versionada. Caminhos são vinculados à viagem e ao UUID do arquivo; MIME e tamanho são limitados no bucket, a imagem atual não pode ser removida antes da troca/limpeza do caminho salvo. **Automatizado:** `supabase/tests/trip_icons.test.sql`; **integração local:** `tests/integration/shared-trips.test.js`.

### Serviços Supabase

A interface chama serviços para autenticação, colaboração e armazenamento. Os testes abaixo usam um cliente simulado. A autorização real continua a cargo das políticas e funções do banco.

- **AC-SERVICOS-01 — Conta e perfil.** Preservar a senha e o endereço de retorno no cadastro, acompanhar a sessão e propagar erros ao sair ou carregar perfis. Se a conta mudar durante o envio da foto, interromper a gravação do perfil.
- **AC-SERVICOS-02 — Colaboração.** Validar o link, a validade do convite e a identificação da viagem aceita. Distinguir falhas de consulta de uma lista vazia de participantes. Consultar o histórico por viagem e versão decrescente em páginas de 20 registros.
- **AC-SERVICOS-03 — Viagens compartilhadas.** Listar as viagens acessíveis por atualização, reler por ID e conferir as respostas de criação e exclusão. Enviar a versão esperada ao gravar o documento ou trocar o ícone. Preservar o estado remoto em conflitos e distinguir falha de gravação de uma confirmação válida. A falha de uma URL assinada mantém os demais ícones disponíveis.
- **AC-SERVICOS-04 — Realtime.** Assinar apenas atualizações da viagem selecionada e reler a versão a cada conexão. Informar falha do canal ou da releitura, ignorar respostas de conexões anteriores e interromper a entrega de eventos após remover o canal.

## Limites conhecidos

- Datas, taxas, tarifas, distâncias, horários, endereços, reservas e links são inseridos pela pessoa usuária; não há integração de mapas, geocodificação, dados de transporte ou câmbio.
- Dados iniciais não são fontes de viagem verificadas.
- Convites não disparam email automático; o compartilhamento do link é manual.
- Documentos são apenas referências e notas; arquivos não são enviados para Storage.
- Conteúdo compartilhado usa um documento JSONB versionado, e não tabelas por cada registro.
- A gestão de várias viagens requer Supabase configurado e uma conta autenticada; sem isso, o app permanece no modo local. Convites continuam dependendo de conta confirmada com o email convidado.
- Testes de integração exigem Docker e Supabase CLI local; não usam URL, chave, conta nem dados de produção.

## Matriz de rastreabilidade

| Critério | Teste automatizado |
|---|---|
| AC-SERVICOS-01 | `src/features/account/services/account.test.js` |
| AC-SERVICOS-02 | `src/features/collaboration/services/collaboration.test.js` |
| AC-SERVICOS-03 | `src/trip/storage/sharedTrips.test.js` |
| AC-SERVICOS-04 | `src/trip/storage/realtime.test.js` |
| AC-NAV-01 | `src/lib/routes.test.js` |
| AC-NAV-03 | `src/App.test.jsx`; `src/lib/routes.test.js` |
| AC-TEMA-01 | `src/components/ThemeControl.test.jsx` |
| AC-LOCAL-01, AC-VISAO-01, AC-ROTEIRO-01, AC-LUGARES-01, AC-HOSPEDAGEM-01, AC-TRANSPORTE-01, AC-ORCAMENTO-01, AC-RESERVA-01, AC-CHECKLIST-01, AC-CHECKLIST-02, AC-DOCUMENTOS-01, AC-PDF-01 | `src/App.test.jsx` |
| AC-PDF-02 | `src/App.test.jsx`; `src/components/TripPrintDocument.test.jsx` |
| AC-PDF-03 | `src/components/TripPrintDocument.test.jsx` |
| AC-VISAO-01, AC-HOSPEDAGEM-01 | `src/lib/dashboard.test.js` |
| AC-HOSPEDAGEM-02 | `src/pages/Stays.test.jsx`; `src/App.test.jsx` |
| AC-HOSPEDAGEM-03 | `src/App.test.jsx` |
| AC-CRONO-01, AC-CRONO-04, AC-CRONO-05 | `src/lib/stops.test.js`; `src/App.test.jsx` |
| AC-CRONO-06 | `src/lib/stops.test.js`; `src/App.test.jsx` |
| AC-CRONO-07 | `src/App.test.jsx` |
| AC-CRONO-08 | `src/App.test.jsx`; `src/lib/stops.test.js`; `src/lib/stayDates.test.js` |
| AC-CRONO-03 | `src/lib/stops.test.js` |
| AC-CLOUD-04 | `src/lib/asyncTimer.test.js` |
| AC-HIST-01 | `src/components/TripChangeHistory.test.jsx` |
| AC-HIST-02 | `tests/integration/shared-trips.test.js` |
| AC-NOME-01 | `src/IconsIntegration.test.jsx`; `src/components/TripChangeHistory.test.jsx`; `tests/integration/shared-trips.test.js` |
| AC-ICONES-01 | `src/components/IconPicker.test.jsx`, `src/IconsIntegration.test.jsx`, `tests/integration/shared-trips.test.js` |
| AC-ICONES-02 | `src/components/IconPicker.test.jsx`, `src/IconsIntegration.test.jsx`, `tests/integration/shared-trips.test.js` |
| AC-ICONES-03 | `supabase/tests/trip_icons.test.sql`; `tests/integration/shared-trips.test.js` |
| AC-AUTH-01 | `src/AuthPanel.test.jsx` |
| AC-BD-01, AC-BD-02, AC-BD-03, AC-BD-04 | `tests/integration/shared-trips.test.js` |
| AC-GESTAO-01, AC-GESTAO-02, AC-GESTAO-04 | `src/TripManager.test.jsx`; `src/lib/tripManagement.test.js`; `supabase/tests/shared_trip_deletion.test.sql` |
| AC-GESTAO-02, AC-GESTAO-03 | `tests/integration/shared-trips.test.js` |
| AC-NAV-02, AC-CRONO-02, AC-CLOUD-01, AC-CLOUD-02, AC-CLOUD-03 | Verificação manual ou ponta a ponta; não cobertos pelos testes automatizados atuais |

## Matriz de rastreabilidade

| Crit?rio | Teste automatizado |
|---|---|
| AC-CLOUD-04 | `src/lib/asyncTimer.test.js` |
| AC-HIST-01 | `src/components/TripChangeHistory.test.jsx` |
| AC-HIST-02 | `tests/integration/shared-trips.test.js` |
| AC-AUTH-01 | `src/AuthPanel.test.jsx` |
| AC-BD-01, AC-BD-02, AC-BD-03, AC-BD-04 | `tests/integration/shared-trips.test.js` |
| AC-GESTAO-01, AC-GESTAO-02, AC-GESTAO-04 | `src/TripManager.test.jsx`; `src/lib/tripManagement.test.js`; `supabase/tests/shared_trip_deletion.test.sql` |
| AC-GESTAO-02, AC-GESTAO-03 | `tests/integration/shared-trips.test.js` |
| AC-CLOUD-01, AC-CLOUD-02, AC-CLOUD-03 | Verificação manual ou ponta a ponta; não cobertos pelos testes automatizados atuais |
