# Conta e viagem compartilhada — critérios de aceite

<!-- criteria-area: conta-colaboracao -->
<!-- criteria-scope: src/components/AuthPanel.jsx, src/components/InviteDialog.jsx, src/components/ProfileIconDialog.jsx, src/components/TripChangeHistory.jsx, src/components/TripManagerDialog.jsx, src/components/TripParticipants.jsx, src/components/TripWorkspaceSetup.jsx, src/data/tripValidation.js, src/lib/asyncTimer.js, src/lib/profilePhoto.js, src/lib/schemaError.js, src/lib/supabase.js, src/lib/tripManagement.js, src/features/account/actions/, src/features/account/hooks/useSession.js, src/features/account/hooks/useAccountProfile.js, src/features/account/services/, src/features/collaboration/services/, src/trip/storage/activeTripStorage.js, src/trip/storage/pendingSyncStorage.js, src/trip/storage/storageKeys.js, src/trip/storage/sharedTrips.js, src/trip/storage/tripIcons.js, src/trip/storage/realtime.js, src/trip/model/editRecord.js, src/trip/model/tripReducer.js, src/trip/hooks/useTripSync.js, src/trip/hooks/useTripParticipants.js, src/trip/sync/, supabase/migrations/ -->

## Critérios

### Conta e viagem compartilhada

Quando `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` estão configuradas, o app oferece cadastro/login por email e senha via Supabase Auth. Sem conta, é possível continuar apenas neste dispositivo. Uma conta sem viagem pode criar uma viagem vazia ou optar por importar a cópia local (inclusive os dados demonstrativos). Ao sair, alterações pendentes ou conflitos bloqueiam a operação; caso contrário, o app pede confirmação. O login, confirmação de email, redirecionamentos e acesso real dependem de configuração no Supabase.

- **AC-AUTH-01 — Cadastro e acesso local:** o formulário envia cadastro/login ao Supabase Auth, informa que a confirmação de email pode ser necessária e oferece continuar sem conta. **Automatizado:** `src/components/AuthPanel.test.jsx` usa cliente simulado, sem request externo.
- **AC-AUTH-02 — Ações de conta e identidade:** a saída revalida pendências, confirma a operação e preserva a sessão em falha; edição de perfil recupera dados, mantém a identidade da sessão e ignora respostas tardias de outra conta. **Automatizado:** `src/features/account/actions/accountActions.test.js`; `src/IconsIntegration.test.jsx`.
- **AC-CLOUD-01 — Criação e importação local.** A criação vazia começa sem registros demonstrativos. A importação exige escolha explícita e leitura local bem-sucedida. Se a leitura falhar, a criação com importação é interrompida. A sessão compartilhada nunca grava na cópia local. **Automatizado** em `src/TripManager.test.jsx` com cliente simulado.
- **AC-CLOUD-03 — Saída segura.** Impedir saída com gravação pendente ou conflito. Após a confirmação, suspender edições até a resposta. Em erro, manter conta, viagem, versão e documento. Saída externa ou troca de conta encerra a edição anterior e invalida respostas atrasadas. Ao continuar sem conta, reler a cópia local. **Automatizado** em `src/TripManager.test.jsx` com cliente simulado.
- **AC-CLOUD-04 — Gravação agendada.** Persistir a revisão antes de enviá-la, aguardar 500 ms e manter uma única gravação em andamento. A resposta e o eco confirmam a revisão uma só vez, em qualquer ordem, e liberam o envio da edição seguinte. Uma confirmação não limpa uma cópia diferente, inclusive de outra aba. Exibir a pendência até a confirmação, mantendo distinguíveis os estados pendente, salvo local, sincronizado, falha e conflito mesmo com o menu fechado. Permitir nova tentativa após falha de armazenamento ou rede. O timer admite cancelamento e encaminha erros do callback. **Automatizado** em `src/lib/asyncTimer.test.js`, `src/TripSync.test.jsx` e `src/trip/model/tripReducer.test.js`.
### Convites, sincronização e acesso

O proprietário pode criar convite para um email; o link é copiado (ou pode ser copiado manualmente), expira em sete dias, é de uso único e não é enviado automaticamente por email. O convidado precisa usar conta confirmada com o mesmo endereço. Proprietários e membros leem a viagem; a função RPC autoriza gravações com controle otimista de versão. A interface preserva gravação pendente local e sinaliza conflito para que a pessoa baixe a cópia ou recarregue explicitamente. Atualizações remotas usam Supabase Realtime. Esses fluxos dependem de migration, Auth, políticas RLS, RPCs, rede e publicação Realtime configurados.

- **AC-BD-01 — Criação, proprietário e RLS:** viagem criada tem versão inicial e associação de proprietário; usuários não membros não leem a viagem. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-BD-02 — Salvamento e conflito:** somente a versão esperada pode gravar; versão antiga retorna conflito e não substitui estado salvo; escrita direta é negada. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-BD-03 — Convites e associação:** apenas proprietário convida; aceite associa conta confirmada do email convidado; token usado não pode ser reutilizado. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-BD-04 — Validação no banco:** nomes, estado JSON e email do convite inválidos são rejeitados pelas RPCs. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-CLOUD-02 — Recuperação e tempo real na interface.** Sem alterações locais, uma atualização remota mais recente substitui o documento. Uma pendência de mesma versão retoma o envio somente após validar o conteúdo bruto. Pendências ou registros remotos inválidos abrem a recuperação antes da normalização/renderização, bloqueiam RPC e mantêm o original exportável. Em conflito, inclusive após reabrir a viagem, a versão remota indicada pode avançar, mas a tela, a cópia persistida e o download mantêm o último rascunho até a confirmação de descarte. A troca de conta ou viagem invalida respostas anteriores. **Automatizado** em `src/TripSync.test.jsx` e `src/trip/model/tripReducer.test.js`. A entrega real pelo Realtime depende de verificação integrada.
- **AC-HIST-01 — Autoria e histórico na interface:** a última alteração registrada identifica seu autor; clicar abre histórico ancorado com horário e áreas alteradas, paginação, fallback para nome ausente e erro de leitura recuperável. Escape ou dispensar fora do painel fecha o popover e devolve o foco ao acionador. A ação “Carregar mais” usa o estilo compacto primário da interface. Viagens anteriores à migration não possuem histórico retroativo. **Automatizado:** `src/components/TripChangeHistory.test.jsx`; fluxo visual e Realtime real dependem de validação local integrada.
- **AC-HIST-02 — Registro e acesso ao histórico:** cada salvamento aceito gera, na mesma transação e versão, um registro com autor autenticado, horário e áreas alteradas, sem copiar valores do conteúdo; conflitos não geram eventos. Somente membros leem o histórico e clientes não o escrevem diretamente. **Integração automatizada:** `tests/integration/shared-trips.test.js`; requer Supabase local descartável.
- **AC-SCHEMA-01 — Schema ausente:** falhas de schema/cache no carregamento do histórico ou dos perfis são exibidas no contexto da respectiva funcionalidade, com orientação para o administrador e detalhe do erro, sem aviso global de perfil; é possível tentar novamente. A edição do perfil aguarda a recuperação dos dados. **Automatizado:** `src/components/TripChangeHistory.test.jsx`, `src/IconsIntegration.test.jsx`.
### Gestão de várias viagens

Com Supabase configurado e uma conta autenticada, o botão “Minhas viagens” abre a lista de viagens acessíveis. É possível alternar entre elas sem substituir seus estados, criar outra viagem vazia ou importar explicitamente a cópia local, aceitar convite com token e excluir uma viagem própria após confirmação. Troca, criação e aceite ficam bloqueados enquanto houver gravação pendente ou conflito; exclusão de uma viagem que não está aberta não altera a edição atual.

- **AC-GESTAO-01 — Seleção de viagens:** abrir “Minhas viagens” lista as viagens acessíveis e identifica a aberta; fechar a seleção mantém a viagem atual. **Automatizado:** `src/TripManager.test.jsx`.
- **AC-GESTAO-02 — Alternância sem perda de dados.** A seleção pertence à conta e cada pendência à conta e à viagem. Ao voltar, a pessoa encontra os registros da viagem. Edições pendentes e conflitos bloqueiam a troca. A seleção antiga só é usada se a viagem estiver acessível. A pendência antiga sem autor permanece intacta e pode ser baixada na viagem correspondente, sem sincronização automática. **Automatizado** em `src/TripManager.test.jsx`, `src/lib/tripManagement.test.js` e `tests/integration/shared-trips.test.js`.
- **AC-GESTAO-03 — Criar ou aceitar convite:** criar outra viagem começa vazia por padrão, com importação local somente se escolhida; convite pode ser aceito por token e continua sujeito à identidade/email autorizados. **Automatizado:** `src/TripManager.test.jsx` e `tests/integration/shared-trips.test.js`.
- **AC-GESTAO-04 — Excluir viagem própria:** exclusão exige confirmação. O diálogo de confirmação bloqueia a gestão de viagens até a escolha e devolve o foco ao botão Excluir ao cancelar. Somente o proprietário pode excluir, e o banco rejeita tentativa de membro não proprietário. **Integração automatizada:** `supabase/tests/shared_trip_deletion.test.sql`; a confirmação visual é exercitada em `src/TripManager.test.jsx`.
- **AC-ICONES-03 — Autorização de imagem da viagem:** Storage privado permite leitura somente a membros, e upload, troca e remoção exigem que a conta seja proprietária tanto na política do Storage quanto na RPC versionada. Caminhos são vinculados à viagem e ao UUID do arquivo; MIME e tamanho são limitados no bucket, a imagem atual não pode ser removida antes da troca/limpeza do caminho salvo. **Automatizado:** `supabase/tests/trip_icons.test.sql`; **integração local:** `tests/integration/shared-trips.test.js`.

### Serviços Supabase

A interface chama serviços para autenticação, colaboração e armazenamento. Os
testes usam um cliente simulado; a autorização real continua a cargo das
políticas e funções existentes do banco.

- **AC-SERVICOS-01 — Conta e perfil:** preservar senha e endereço de retorno no
  cadastro, acompanhar a sessão e propagar erros ao sair ou carregar perfis. Se
  a conta mudar durante o envio da foto, interromper a gravação do perfil.
- **AC-SERVICOS-02 — Colaboração:** validar link, validade do convite e
  identificação da viagem aceita. Distinguir falha de consulta de lista vazia
  de participantes. Consultar histórico por viagem e versão decrescente, em
  páginas de 20 registros.
- **AC-SERVICOS-03 — Viagens compartilhadas e consultas:** listar por atualização, reler por
  ID e conferir respostas de criação e exclusão. Enviar versão esperada ao
  gravar documento ou trocar ícone. Distinguir conflito, falha de gravação e
  confirmação válida; uma URL assinada inválida não impede os demais ícones.
  A lista de participantes e as URLs assinadas são reutilizadas enquanto a
  viagem e os caminhos dos ícones não mudarem, sem repetir consultas por
  versões do documento.
- **AC-SERVICOS-04 — Realtime:** assinar apenas a viagem selecionada, reler a
  versão a cada conexão, informar falha do canal ou releitura, ignorar respostas
  antigas e interromper eventos após remover o canal.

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
| AC-AUTH-01 | `src/components/AuthPanel.test.jsx` |
| AC-AUTH-02 | `src/features/account/actions/accountActions.test.js`; `src/IconsIntegration.test.jsx` |
| AC-CLOUD-01, AC-CLOUD-03 | `src/TripManager.test.jsx` (cliente simulado) |
| AC-CLOUD-02, AC-CLOUD-04 | `src/TripSync.test.jsx`, `src/trip/model/tripReducer.test.js` |
| AC-CLOUD-04 | `src/lib/asyncTimer.test.js` |
| AC-BD-01, AC-BD-02, AC-BD-03, AC-BD-04 | `tests/integration/shared-trips.test.js` |
| AC-HIST-01 | `src/components/TripChangeHistory.test.jsx` |
| AC-HIST-02 | `tests/integration/shared-trips.test.js` |
| AC-SCHEMA-01 | `src/components/TripChangeHistory.test.jsx`, `src/IconsIntegration.test.jsx` |
| AC-GESTAO-01 | `src/TripManager.test.jsx` |
| AC-GESTAO-02 | `src/TripManager.test.jsx`, `src/lib/tripManagement.test.js`, `tests/integration/shared-trips.test.js` |
| AC-GESTAO-03 | `src/TripManager.test.jsx`, `tests/integration/shared-trips.test.js` |
| AC-GESTAO-04 | `src/TripManager.test.jsx`, `supabase/tests/shared_trip_deletion.test.sql` |
| AC-ICONES-03 | `supabase/tests/trip_icons.test.sql`, `tests/integration/shared-trips.test.js` |
