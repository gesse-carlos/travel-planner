# Funcionalidades e critérios de aceite — Rota

Este documento descreve o comportamento encontrado no código do aplicativo. Os dados iniciais de “Eurotrip 2027” são demonstrativos, não cotações nem reservas verificadas. As verificações automatizadas referenciam os IDs abaixo para manter a relação entre funcionalidade, critério e teste.

## Regra de manutenção

Toda vez que uma funcionalidade for adicionada ou alterada, atualize este catálogo na mesma mudança: descreva o comportamento realmente entregue, acrescente ou ajuste critérios de aceite verificáveis e IDs estáveis, e crie ou atualize testes que citem esses IDs. Quando um critério ainda depender de verificação manual ou de infraestrutura externa, marque-o explicitamente e não o apresente como validado automaticamente.

O CI também exige que mudanças em `src/`, migrations ou Supabase Functions alterem este catálogo e incluam um caso de teste automatizado com o ID de cada critério novo/alterado. Critérios manuais ou pendentes só podem permanecer sem teste enquanto nenhuma implementação correspondente for adicionada ao código. O ruleset ativo da branch principal exige que o workflow passe antes do merge; o GitHub não impede uma aprovação de review antecipada.

## Funcionalidades e critérios

### Navegação e apresentação

O aplicativo oferece visão geral, cronograma, roteiro diário, lugares e atividades, hospedagens, transportes, orçamento, reservas, checklists e documentos/notas. Cada seção possui uma rota amigável; o menu móvel pode ser aberto e fechado. A interface tem estilos responsivos para telas menores.

- **AC-NAV-01 — Rotas das seções:** cada seção abre na sua rota, inclusive por acesso direto; barra final, query e fragmento não impedem identificar a página; caminho desconhecido retorna à visão geral. **Automatizado:** `src/lib/routes.test.js` e `src/App.test.jsx`.
- **AC-NAV-02 — Histórico e menu móvel:** voltar/avançar atualiza a seção; selecionar uma opção fecha o menu móvel. **Verificação manual:** requer navegador em larguras desktop e móvel.
- **AC-NAV-03 — Identidade da aba:** o favicon usa o mesmo símbolo da marca do painel; o título identifica a seção em acesso direto, navegação interna e histórico, com visão geral como fallback para rota desconhecida. **Automatizado:** `src/App.test.jsx` e `src/lib/routes.test.js`.
- **AC-NAV-04 — Barra lateral em telas baixas:** em telas desktop de baixa altura, a barra lateral ocupa a altura visível, mantém marca e perfil no alto à esquerda e a seleção de viagem fixa, permitindo rolar a navegação sem perder acesso ao perfil; o menu móvel conserva os controles e permite navegar entre seções. **Automatizado:** `src/App.test.jsx` verifica o contrato de rolagem e a navegação móvel; **verificação visual:** notebook de 1280 × 720, painel com 560 px de altura e temas claro/escuro.
- **AC-NAV-05 — Breadcrumb da viagem:** nas seções da viagem, seu nome é um link acessível por clique ou teclado para a visão geral da mesma viagem; na visão geral não oferece navegação redundante. A seleção de viagem e a ação “Minhas viagens” permanecem inalteradas; o nome continua disponível em telas móveis. **Automatizado:** `src/App.test.jsx` e `src/TripManager.test.jsx`; **verificação visual manual:** larguras e temas suportados.
- **AC-TEMA-01 — Tema da interface:** alternância acessível entre claro e escuro, disponível também nas telas de acesso; escolha salva neste navegador separadamente da viagem. Sem escolha válida, usa e acompanha a preferência do sistema; falha ao salvar é informada. O PDF conserva a apresentação clara. **Automatizado:** `src/components/ThemeControl.test.jsx`; **verificação visual manual:** contraste e impressão nas telas e larguras suportadas.
- **AC-TEMA-02 — Paleta escura:** fundo `#0B110D`, superfícies `#162A2E` e realces `#53627A`; cores claras permanecem inalteradas e textos principais, secundários e de alerta contrastam com os realces. **Automatizado:** `src/components/ThemeControl.test.jsx` verifica vínculos das variáveis e contraste; **verificação visual manual:** telas e larguras suportadas.
- **AC-ICONES-01 — Ícone da conta:** usuário autenticado escolhe com prévia um ícone integrado ou padrão; escolha pertence à conta e é exibida no perfil e nas novas notas compartilhadas do autor. Perfis antigos, notas sem autor e ícones desconhecidos usam fallback; alterações de outros perfis são carregadas ao reabrir a viagem ou atualizar sua versão. Somente a própria conta escreve e integrantes de viagem comum podem ler. **Automatizado:** `src/components/IconPicker.test.jsx`, `src/IconsIntegration.test.jsx`; **integração local:** `tests/integration/shared-trips.test.js`.
- **AC-ICONES-02 — Ícone da viagem:** edição acessível com prévia e escolha padrão; ícone integra o estado local ou compartilhado e aparece na identificação e seleção da viagem, preservando fallback para dados antigos. **Automatizado:** `src/components/IconPicker.test.jsx`, `src/IconsIntegration.test.jsx`; **integração local:** `tests/integration/shared-trips.test.js`.
- **AC-FOTO-01 — Foto da conta:** uma conta pode enviar JPEG, PNG ou WebP não vazio de até 2 MiB, escolher novamente um ícone integrado ou padrão e ver a foto no perfil e nas notas atribuídas ao autor. O arquivo fica em bucket público, acessível pelo link; somente o dono pode gravar na sua pasta. Falhas de upload ou salvamento são informadas; bucket ausente orienta a procurar um administrador para verificar o projeto e as migrations, preservando a seleção. **Automatizado:** `src/components/IconPicker.test.jsx`, `src/IconsIntegration.test.jsx`, `src/lib/profilePhoto.test.js`; **integração local:** `tests/integration/profile-photos.test.js`.
- **AC-PERFIL-01 — Perfil na navegação:** exibe o nome de exibição salvo, atualizado após salvar e ao carregar, ou email (e, na ausência deste, Viajante) como fallback. Dados e ações ocupam linhas separadas; nome e papel usam reticências quando necessário. A edição oferece campos e seletor de foto em português, acessíveis por teclado, nos temas claro e escuro. **Automatizado:** `src/IconsIntegration.test.jsx`, `src/components/IconPicker.test.jsx`; **verificação visual:** larguras desktop e móvel.
- **AC-NOME-01 — Nome de exibição:** a própria conta pode salvar ou remover um nome de até 120 caracteres na edição do perfil, preservando ícone e foto e recebendo erros de salvamento. O histórico usa o nome salvo nas novas alterações e preenche registros anteriores sem nome somente quando possuem o mesmo autor identificado; nomes já registrados e entradas sem autor permanecem inalterados. Sem nome, mantém-se o fallback. Apenas a própria conta edita seu perfil; a visibilidade segue as políticas existentes. **Automatizado:** `src/IconsIntegration.test.jsx`, `src/components/TripChangeHistory.test.jsx`; **integração local:** `tests/integration/shared-trips.test.js`.
- **AC-DIALOGO-01 — Diálogos da aplicação:** confirmações e edição de tarefas usam modais próprios, preservam avisos e só aplicam alterações após confirmação. Remover etapa informa que os demais dados são mantidos e quantos registros relacionados podem perder a correspondência. Cancelamento e Escape preservam dados; foco inicial, ciclo de teclado e retorno de foco são suportados. Dados alterados durante a confirmação exigem nova revisão. Impressão e controles impostos pelo navegador não são substituídos. **Automatizado:** `src/App.test.jsx`, `src/TripManager.test.jsx` e `src/components/ConfirmDialog.test.jsx`; **verificação visual manual:** larguras e temas suportados.

### Dados locais e visão geral

Sem sessão compartilhada ativa, o estado do planejador é salvo no `localStorage` deste navegador. O primeiro uso mostra uma viagem e tarefas/atividades demonstrativas. A visão geral resume datas, dias, etapas, países, hospedagens, orçamento, próximos registros e pendências. Comentários são anotações simples e locais; no modo compartilhado ficam no estado JSON da viagem, sem autoria individual ou conversa em tempo real própria.

- **AC-LOCAL-01 — Persistência local:** alterações feitas sem conta aparecem novamente no mesmo navegador; os dados iniciais demonstrativos são identificáveis pelo conteúdo de exemplo. **Automatizado:** `src/App.test.jsx`.
- **AC-VISAO-01 — Resumo e comentários:** a visão geral deriva seus totais e próximos itens dos registros; comentário vazio não é incluído e uma anotação adicionada pode ser removida. **Automatizado:** `src/App.test.jsx` cobre adicionar/remover comentário.
- **AC-VIAJANTES-01 — Participantes:** em viagem compartilhada, o cabeçalho conta membros efetivos, incluindo proprietário, e abre uma lista acessível com nome disponível, ícone ou foto e fallback para perfil ausente. Convites não aceitos não contam; falhas são informadas com opção de repetição. Somente membros podem consultar participantes. No modo local, usa a lista do planejamento. **Automatizado:** `src/components/TripParticipants.test.jsx`; **integração local:** `tests/integration/shared-trips.test.js`.

### Cronograma de destinos

O usuário pode alterar nome, data inicial e duração, adicionar/editar/remover etapas, definir as datas inicial e final de cada etapa, alterar a ordem entre etapas na mesma data e distribuir dias. Destinos contam as datas inicial e final inclusivamente; voos mostram partida e chegada, podem durar um dia entre datas diferentes e compartilhar a data de chegada com a etapa seguinte. A duração geral da viagem conta inclusivamente. A alocação deve caber no intervalo visível: destinos contam os dois extremos e voos contam dias decorridos, com mínimo de um. Alterar a alocação recalcula o fim da etapa e desloca etapas consecutivas posteriores, preservando suas durações e a sequência; intervalos explícitos com lacunas são mantidos. Editar datas não muda a alocação e não é permitido salvar uma alocação maior que o intervalo. Etapas antigas sem datas recebem intervalos derivados da sequência existente, com voos de ida reconhecidos antes dos destinos. Reduções que exigem liberar dias pedem uma distribuição explícita; cada etapa mantida deve ter ao menos um dia. O app sinaliza divergência de datas em hospedagens, atividades, trechos e reservas sem apagá-los.

- **AC-CRONO-01 — Datas e duração:** cada etapa pode ter datas explícitas; intervalos de destinos incluem ambas as datas e voos exibem partida→chegada (26→27 pode durar 1 dia); a chegada pode coincidir com o início da próxima etapa; intervalo invertido é recusado, alocação maior que o intervalo visível não é salva e editar datas não muda uma alocação compatível. **Automatizado:** `src/lib/stops.test.js` e `src/App.test.jsx`.
- **AC-CRONO-02 — Redistribuição e conflitos:** uma alteração que exige reduzir dias só é confirmada quando a distribuição solicitada é válida; dados conflitantes são preservados e listados. **Verificação manual:** testar modal de realocação e registros fora do intervalo.
- **AC-CRONO-03 — Integridade das etapas:** adicionar etapa a cronograma vazio não cria entradas inválidas; novas etapas ficam antes do voo de retorno; normalização remove entradas malformadas. **Automatizado:** `src/lib/stops.test.js`.
- **AC-CRONO-04 — Ordem cronológica e compatibilidade:** etapas são exibidas pela data inicial, mantendo ordem salva em datas iguais; adicionar destino após o único voo de ida mantém a sequência, e estado legado com voo de ida salvo depois do destino é apresentado com o voo primeiro. **Automatizado:** `src/lib/stops.test.js` e `src/App.test.jsx`.
- **AC-CRONO-05 — Consistência entre alocação e viagem:** os botões de alocação ajustam datas da etapa e deslocam apenas etapas consecutivas; o início move as etapas preservando a duração, e duração/data final mantêm o intervalo geral inclusivo. Lacunas explícitas são preservadas, e datas de voos continuam permitindo chegada no dia seguinte para uma alocação de um dia. **Automatizado:** `src/App.test.jsx` e `src/lib/stops.test.js`.
- **AC-CRONO-06 — Bate-volta:** criar e editar o tipo bate-volta exige um dia alocado e datas de ida e retorno iguais; ele é identificado no cronograma, persiste no estado e acompanha deslocamentos consecutivos sem mudar sua duração. Não gera sugestão de hospedagem. A alocação conta como um dia, como as demais etapas; datas podem coincidir com outra etapa. **Automatizado:** `src/App.test.jsx` e `src/lib/stops.test.js`.
- **AC-CRONO-07 — Atualização imediata e saldo:** cada duração numérica válida atualiza a data final durante a digitação, sem perder foco ou o valor parcial. Se for menor que os dias alocados, a data é identificada como provisória e a redução só é salva após redistribuição explícita ao sair do campo. Início e fim atualizam os demais campos. Alocar ou liberar dias atualiza imediatamente o saldo sem alterar a duração da viagem; cliques repetidos não ultrapassam o saldo. Exceder o saldo ao adicionar, editar ou usar o botão de alocação exige redistribuição explícita; valores numéricos inseguros ou datas fora do intervalo suportado são recusados. Cancelar preserva a edição e nenhuma etapa é reduzida automaticamente. **Automatizado:** `src/App.test.jsx`.
- **AC-CRONO-08 — Check-out de destino:** um destino pode ter check-out explícito igual ou posterior ao fim, sem acrescentar dias alocados; vazio usa o dia seguinte ao fim sem alterar dados antigos. Ao deslocar ou redimensionar etapas, check-outs explícitos acompanham o deslocamento do fim; edição manual exige data consistente. Hospedagens são comparadas ao destino e check-out correspondentes, inclusive em visitas repetidas; conflitos de local ou datas continuam sinalizados e o ajuste da hospedagem exige confirmação. A ação apresenta o período do destino e pode ser acionada por teclado. Voos e bate-voltas não ganham check-out. **Automatizado:** `src/App.test.jsx`, `src/lib/stops.test.js`, `src/lib/stayDates.test.js`.

### Roteiro diário e lugares/atividades

O roteiro mostra um calendário mensal, atividades do dia selecionado, ordenação manual, notas de transporte por dia e a etapa/destino correspondente. Lugares/atividades podem ser cadastrados, editados, removidos, marcados como favoritos e associados manualmente a cidade, categoria, data, horário, custo, link e observações.

- **AC-ROTEIRO-01 — Calendário e atividades do dia:** navegar entre meses, selecionar dia, cadastrar atividade e editar/remover/ordenar as atividades desse dia. **Automatizado:** `src/App.test.jsx` navega no calendário e cadastra.
- **AC-LUGARES-01 — Cadastro e favoritos:** um lugar/atividade cadastrado é exibido; o estado favorito alterna sem perder o registro. **Automatizado:** `src/App.test.jsx`.

### Hospedagens e transportes

Hospedagens são registros manuais com cidade, endereço, datas, diárias, valor, moeda, status, link e notas. O app compara a cidade e o período com a etapa do cronograma e oferece ação explícita para usar as datas daquela etapa; diferenças de caixa ou espaços periféricos não impedem a associação, inclusive para registros já salvos, e uma mudança de cronograma não altera a estadia sozinha. Transportes registram origem/destino, data, hora, modal, estado, distância/duração informadas, valor, link e notas. Não há mapa, geocodificação, busca de horários, tarifas ou cálculo automático de rota.

- **AC-HOSPEDAGEM-01 — Cadastro e datas:** exibir estadias cadastradas e apontar que a mudança de cronograma não as atualiza automaticamente; eventual ajuste exige ação explícita. **Automatizado:** `src/App.test.jsx` verifica cadastro e aviso.
- **AC-HOSPEDAGEM-02 — País da estadia:** cartões e resumo exibem a bandeira acessível do país informado quando suportado ou, sem país informado, do destino com cidade inequívoca; país desconhecido, não suportado ou ambíguo recebe ícone neutro, sem bandeira inventada. Destinos sem hospedagem exibem sua bandeira quando suportada. **Automatizado:** `src/pages/Stays.test.jsx` e `src/App.test.jsx`.
- **AC-HOSPEDAGEM-03 — Comparação da cidade:** nomes que diferem apenas por maiúsculas/minúsculas ou espaços Unicode no início/fim correspondem à mesma cidade nos registros existentes e novos; cidades diferentes e conflitos reais de datas continuam sinalizados. **Automatizado:** `src/App.test.jsx`.
- **AC-TRANSPORTE-01 — Trechos manuais:** exibir trechos cadastrados e deixar claro que mapa/cálculo automático não está configurado. **Automatizado:** `src/App.test.jsx`.

### Orçamento e reservas

Itens de orçamento guardam valores previstos e realizados em moeda original, categoria, destino, viajante, status e observações. A moeda de referência pode ser escolhida. Conversão só ocorre quando há taxa manual compatível com a moeda de referência; não há cotação cambial automática. Reservas guardam tipo, destino/atividade, datas, valor, moeda, status, link e notas. Trechos de transporte aparecem como registros associados na área de reservas, sem criar uma reserva automática.

- **AC-ORCAMENTO-01 — Totais e conversão:** exibir os valores originais e só incluir valor estrangeiro no total convertido quando houver taxa informada para a moeda de referência; mostrar previsto, realizado e saldo. **Automatizado:** `src/App.test.jsx`.
- **AC-RESERVA-01 — Cadastro de reserva:** uma reserva cadastrada é listada com status e campos manuais; trechos de transporte continuam na sua área de origem. **Automatizado:** `src/App.test.jsx`.

### Checklists e documentos/notas

Há listas separadas de pré-viagem e bagagem. Tarefas podem ser adicionadas por modal, concluídas, editadas ou removidas; o progresso é calculado pela quantidade concluída. Documentos/notas guardam título, tipo, relação, link e texto. Essa área não faz upload de arquivos e não deve guardar credenciais ou dados sensíveis.

- **AC-CHECKLIST-01 — Tarefas:** concluir tarefa atualiza estado e contador de progresso; adicionar, editar e remover operam sobre a lista apropriada. **Automatizado:** `src/App.test.jsx` cobre conclusão e progresso.
- **AC-CHECKLIST-02 — Adicionar tarefa:** cada lista abre um modal com nome obrigatório, salva o nome sem espaços externos na lista selecionada e não cria tarefas vazias ou canceladas. O diálogo recebe foco, mantém a navegação por teclado, fecha com Escape e devolve o foco ao botão de origem. **Automatizado:** `src/App.test.jsx`.
- **AC-DOCUMENTOS-01 — Referências:** exibir notas/links cadastrados e informar que não há upload de arquivos. **Automatizado:** `src/App.test.jsx`.

### Exportação

“Exportar PDF” abre a impressão do navegador com um documento próprio da viagem, independentemente da seção aberta; o usuário escolhe imprimir ou salvar como PDF. O documento reúne o cronograma e os registros preenchidos, sem controles de edição. Não há geração de PDF no servidor.

- **AC-PDF-01 — Impressão:** acionar exportação abre o fluxo de impressão do navegador. **Automatizado:** `src/App.test.jsx` verifica a chamada a `window.print`.
- **AC-PDF-02 — Cronograma de leitura:** apresentar nome, período, duração e etapas com datas, dias e tipo (destino, voo/transporte ou bate-volta), sem controles editáveis, em qualquer seção. **Automatizado:** `src/components/TripPrintDocument.test.jsx` e `src/App.test.jsx`.
- **AC-PDF-03 — Conteúdo da viagem:** incluir registros e notas preenchidos, tarefas e seus estados, sem controles editáveis, com quebras e texto adaptados à impressão. **Automatizado:** `src/components/TripPrintDocument.test.jsx`; paginação visual depende do navegador de impressão.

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
- **AC-HIST-01 — Autoria e histórico na interface:** a última alteração registrada identifica seu autor; clicar abre histórico ancorado com horário e áreas alteradas, paginação, fallback para nome ausente e erro de leitura recuperável. Viagens anteriores à migration não possuem histórico retroativo. **Automatizado:** `src/components/TripChangeHistory.test.jsx`; fluxo visual e Realtime real dependem de validação local integrada.
- **AC-HIST-02 — Registro e acesso ao histórico:** cada salvamento aceito gera, na mesma transação e versão, um registro com autor autenticado, horário e áreas alteradas, sem copiar valores do conteúdo; conflitos não geram eventos. Somente membros leem o histórico e clientes não o escrevem diretamente. **Integração automatizada:** `tests/integration/shared-trips.test.js`; requer Supabase local descartável.
- **AC-SCHEMA-01 — Schema ausente:** falhas de schema/cache no carregamento do histórico ou dos perfis são exibidas no contexto da respectiva funcionalidade, com orientação para o administrador e detalhe do erro, sem aviso global de perfil; é possível tentar novamente. A edição do perfil aguarda a recuperação dos dados. **Automatizado:** `src/components/TripChangeHistory.test.jsx`, `src/IconsIntegration.test.jsx`.

### Gestão de várias viagens

Com Supabase configurado e uma conta autenticada, o botão “Minhas viagens” abre a lista de viagens acessíveis. É possível alternar entre elas sem substituir seus estados, criar outra viagem vazia ou importar explicitamente a cópia local, aceitar convite com token e excluir uma viagem própria após confirmação. Troca, criação e aceite ficam bloqueados enquanto houver gravação pendente ou conflito; exclusão de uma viagem que não está aberta não altera a edição atual.

- **AC-GESTAO-01 — Seleção de viagens:** abrir “Minhas viagens” lista as viagens acessíveis e identifica a aberta; fechar a seleção mantém a viagem atual. **Automatizado:** `src/TripManager.test.jsx`.
- **AC-GESTAO-02 — Alternância sem perda de dados:** abrir outra viagem carrega seus próprios registros; voltar à anterior restaura os registros dela, e alterações pendentes/conflitos bloqueiam a troca. **Automatizado:** `src/TripManager.test.jsx`, `src/lib/tripManagement.test.js` e `tests/integration/shared-trips.test.js`.
- **AC-GESTAO-03 — Criar ou aceitar convite:** criar outra viagem começa vazia por padrão, com importação local somente se escolhida; convite pode ser aceito por token e continua sujeito à identidade/email autorizados. **Automatizado:** `src/TripManager.test.jsx` e `tests/integration/shared-trips.test.js`.
- **AC-GESTAO-04 — Excluir viagem própria:** exclusão exige confirmação; somente o proprietário pode excluir, e o banco rejeita tentativa de membro não proprietário. **Integração automatizada:** `supabase/tests/shared_trip_deletion.test.sql`; a confirmação visual é exercitada em `src/TripManager.test.jsx`.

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
| AC-AUTH-01 | `src/AuthPanel.test.jsx` |
| AC-BD-01, AC-BD-02, AC-BD-03, AC-BD-04 | `tests/integration/shared-trips.test.js` |
| AC-GESTAO-01, AC-GESTAO-02, AC-GESTAO-04 | `src/TripManager.test.jsx`; `src/lib/tripManagement.test.js`; `supabase/tests/shared_trip_deletion.test.sql` |
| AC-GESTAO-02, AC-GESTAO-03 | `tests/integration/shared-trips.test.js` |
| AC-NAV-02, AC-CRONO-02, AC-CLOUD-01, AC-CLOUD-02, AC-CLOUD-03 | Verificação manual ou ponta a ponta; não cobertos pelos testes automatizados atuais |
