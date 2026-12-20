# Funcionalidades e critérios de aceite — Rota

Este documento descreve o comportamento encontrado no código do aplicativo. Os dados iniciais de “Eurotrip 2027” são demonstrativos, não cotações nem reservas verificadas. As verificações automatizadas referenciam os IDs abaixo para manter a relação entre funcionalidade, critério e teste.

## Regra de manutenção

Toda vez que uma funcionalidade for adicionada ou alterada, atualize este catálogo na mesma mudança: descreva o comportamento realmente entregue, acrescente ou ajuste critérios de aceite verificáveis e IDs estáveis, e crie ou atualize testes que citem esses IDs. Quando um critério ainda depender de verificação manual ou de infraestrutura externa, marque-o explicitamente e não o apresente como validado automaticamente.

O CI também exige que mudanças em `src/`, migrations ou Supabase Functions alterem este catálogo e incluam um caso de teste automatizado com o ID de cada critério novo/alterado. Critérios manuais ou pendentes só podem permanecer sem teste enquanto nenhuma implementação correspondente for adicionada ao código. O ruleset ativo da branch principal exige que o workflow passe antes do merge; o GitHub não impede uma aprovação de review antecipada.

## Funcionalidades e critérios

### Navegação e apresentação

O aplicativo oferece visão geral, cronograma, roteiro diário, lugares e atividades, hospedagens, transportes, orçamento, reservas, checklists e documentos/notas. Cada seção possui uma rota amigável; o menu móvel pode ser aberto e fechado. A interface tem estilos responsivos para telas menores.

- **AC-NAV-01 — Rotas das seções:** cada seção abre na sua rota; barra final, query e fragmento não impedem identificar a página; caminho desconhecido retorna à visão geral. **Automatizado:** `src/lib/routes.test.js`.
- **AC-NAV-02 — Histórico e menu móvel:** voltar/avançar atualiza a seção; selecionar uma opção fecha o menu móvel. **Verificação manual:** requer navegador em larguras desktop e móvel.

### Dados locais e visão geral

Sem sessão compartilhada ativa, o estado do planejador é salvo no `localStorage` deste navegador. O primeiro uso mostra uma viagem e tarefas/atividades demonstrativas. A visão geral resume datas, dias, etapas, países, hospedagens, orçamento, próximos registros e pendências. Comentários são anotações simples e locais; no modo compartilhado ficam no estado JSON da viagem, sem autoria individual ou conversa em tempo real própria.

- **AC-LOCAL-01 — Persistência local:** alterações feitas sem conta aparecem novamente no mesmo navegador; os dados iniciais demonstrativos são identificáveis pelo conteúdo de exemplo. **Automatizado:** `src/App.test.jsx`.
- **AC-VISAO-01 — Resumo e comentários:** a visão geral deriva seus totais e próximos itens dos registros; comentário vazio não é incluído e uma anotação adicionada pode ser removida. **Automatizado:** `src/App.test.jsx` cobre adicionar/remover comentário.

### Cronograma de destinos

O usuário pode alterar nome, data inicial e duração, adicionar/editar/remover etapas, alterar sua ordem e distribuir dias. Voo/transporte também ocupa dias. Reduções que exigem liberar dias pedem uma distribuição explícita; cada etapa mantida deve ter ao menos um dia. O app calcula datas consecutivas e sinaliza divergência de datas em hospedagens, atividades, trechos e reservas sem apagá-los.

- **AC-CRONO-01 — Datas e duração:** etapas consecutivas determinam períodos e data final a partir da data inicial; duração inválida é recusada. **Verificação manual:** o fluxo de interface ainda não tem teste automatizado dedicado.
- **AC-CRONO-02 — Redistribuição e conflitos:** uma alteração que exige reduzir dias só é confirmada quando a distribuição solicitada é válida; dados conflitantes são preservados e listados. **Verificação manual:** testar modal de realocação e registros fora do intervalo.

### Roteiro diário e lugares/atividades

O roteiro mostra um calendário mensal, atividades do dia selecionado, ordenação manual, notas de transporte por dia e a etapa/destino correspondente. Lugares/atividades podem ser cadastrados, editados, removidos, marcados como favoritos e associados manualmente a cidade, categoria, data, horário, custo, link e observações.

- **AC-ROTEIRO-01 — Calendário e atividades do dia:** navegar entre meses, selecionar dia, cadastrar atividade e editar/remover/ordenar as atividades desse dia. **Automatizado:** `src/App.test.jsx` navega no calendário e cadastra.
- **AC-LUGARES-01 — Cadastro e favoritos:** um lugar/atividade cadastrado é exibido; o estado favorito alterna sem perder o registro. **Automatizado:** `src/App.test.jsx`.

### Hospedagens e transportes

Hospedagens são registros manuais com cidade, endereço, datas, diárias, valor, moeda, status, link e notas. O app compara o período com a etapa do cronograma e oferece ação explícita para usar as datas daquela etapa; uma mudança de cronograma não altera a estadia sozinha. Transportes registram origem/destino, data, hora, modal, estado, distância/duração informadas, valor, link e notas. Não há mapa, geocodificação, busca de horários, tarifas ou cálculo automático de rota.

- **AC-HOSPEDAGEM-01 — Cadastro e datas:** exibir estadias cadastradas e apontar que a mudança de cronograma não as atualiza automaticamente; eventual ajuste exige ação explícita. **Automatizado:** `src/App.test.jsx` verifica cadastro e aviso.
- **AC-TRANSPORTE-01 — Trechos manuais:** exibir trechos cadastrados e deixar claro que mapa/cálculo automático não está configurado. **Automatizado:** `src/App.test.jsx`.

### Orçamento e reservas

Itens de orçamento guardam valores previstos e realizados em moeda original, categoria, destino, viajante, status e observações. A moeda de referência pode ser escolhida. Conversão só ocorre quando há taxa manual compatível com a moeda de referência; não há cotação cambial automática. Reservas guardam tipo, destino/atividade, datas, valor, moeda, status, link e notas. Trechos de transporte aparecem como registros associados na área de reservas, sem criar uma reserva automática.

- **AC-ORCAMENTO-01 — Totais e conversão:** exibir os valores originais e só incluir valor estrangeiro no total convertido quando houver taxa informada para a moeda de referência; mostrar previsto, realizado e saldo. **Automatizado:** `src/App.test.jsx`.
- **AC-RESERVA-01 — Cadastro de reserva:** uma reserva cadastrada é listada com status e campos manuais; trechos de transporte continuam na sua área de origem. **Automatizado:** `src/App.test.jsx`.

### Checklists e documentos/notas

Há listas separadas de pré-viagem e bagagem. Tarefas podem ser adicionadas por prompt, concluídas, editadas ou removidas; o progresso é calculado pela quantidade concluída. Documentos/notas guardam título, tipo, relação, link e texto. O app não faz upload de arquivos nem deve guardar credenciais ou dados sensíveis.

- **AC-CHECKLIST-01 — Tarefas:** concluir tarefa atualiza estado e contador de progresso; adicionar, editar e remover operam sobre a lista apropriada. **Automatizado:** `src/App.test.jsx` cobre conclusão e progresso.
- **AC-DOCUMENTOS-01 — Referências:** exibir notas/links cadastrados e informar que não há upload de arquivos. **Automatizado:** `src/App.test.jsx`.

### Exportação

“Exportar PDF” chama a impressão do navegador; o usuário escolhe imprimir ou salvar como PDF. Não há geração de PDF no servidor.

- **AC-PDF-01 — Impressão:** acionar exportação abre o fluxo de impressão do navegador. **Automatizado:** `src/App.test.jsx` verifica a chamada a `window.print`.

### Conta e viagem compartilhada

Quando `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` estão configuradas, o app oferece cadastro/login por email e senha via Supabase Auth. Sem conta, é possível continuar apenas neste dispositivo. Uma conta sem viagem pode criar uma viagem vazia ou optar por importar a cópia local (inclusive os dados demonstrativos). Ao sair, alterações pendentes ou conflitos bloqueiam a operação; caso contrário, o app pede confirmação. O login, confirmação de email, redirecionamentos e acesso real dependem de configuração no Supabase.

- **AC-AUTH-01 — Cadastro e acesso local:** o formulário envia cadastro/login ao Supabase Auth, informa que a confirmação de email pode ser necessária e oferece continuar sem conta. **Automatizado:** `src/AuthPanel.test.jsx` usa cliente simulado, sem request externo.
- **AC-CLOUD-01 — Criação/importação:** a criação vazia começa sem os registros demonstrativos; a importação só ocorre se escolhida explicitamente e mantém a cópia local separada. **Dependente de Supabase/Auth:** verificar em ambiente de teste local autenticado.
- **AC-CLOUD-03 — Saída segura:** impedir saída enquanto houver gravação pendente ou conflito; quando permitido, confirmar antes de encerrar a sessão. **Verificação manual:** depende de sessão e estado de sincronização.

### Convites, sincronização e acesso

O proprietário pode criar convite para um email; o link é copiado (ou pode ser copiado manualmente), expira em sete dias, é de uso único e não é enviado automaticamente por email. O convidado precisa usar conta confirmada com o mesmo endereço. Proprietários e membros leem a viagem; a função RPC autoriza gravações com controle otimista de versão. A interface preserva gravação pendente local e sinaliza conflito para que a pessoa baixe a cópia ou recarregue explicitamente. Atualizações remotas usam Supabase Realtime. Esses fluxos dependem de migration, Auth, políticas RLS, RPCs, rede e publicação Realtime configurados.

- **AC-BD-01 — Criação, proprietário e RLS:** viagem criada tem versão inicial e associação de proprietário; usuários não membros não leem a viagem. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-BD-02 — Salvamento e conflito:** somente a versão esperada pode gravar; versão antiga retorna conflito e não substitui estado salvo; escrita direta é negada. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-BD-03 — Convites e associação:** apenas proprietário convida; aceite associa conta confirmada do email convidado; token usado não pode ser reutilizado. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-BD-04 — Validação no banco:** nomes, estado JSON e email do convite inválidos são rejeitados pelas RPCs. **Integração automatizada:** `tests/integration/shared-trips.test.js`.
- **AC-CLOUD-02 — Recuperação e tempo real na interface:** edição pendente permanece local após erro; conflito requer escolha explícita; atualizações de outro membro são recebidas após assinatura Realtime. **Dependente de Supabase/Auth/Realtime:** verificação ponta a ponta ainda manual.

### Gestão de várias viagens — em desenvolvimento, ainda não entregue

Os comportamentos abaixo foram solicitados para implementação em trabalho paralelo e **não existem no código desta revisão**. Eles não devem ser considerados disponíveis até que a implementação e seus testes estejam presentes.

- **AC-GESTAO-01 — Voltar à seleção:** a partir de uma viagem aberta, a pessoa consegue voltar à seleção de viagens sem apagar nem sobrescrever a viagem atual.
- **AC-GESTAO-02 — Alternar viagens:** selecionar outra viagem carrega o estado correto; ao voltar à anterior, seus dados continuam preservados e nenhuma alteração é aplicada à viagem errada.
- **AC-GESTAO-03 — Criar ou aceitar convite:** na seleção, é possível iniciar outra viagem ou aceitar um convite colando o token; falha de token não remove nem troca a viagem já existente.
- **AC-GESTAO-04 — Excluir viagem própria:** excluir exige confirmação explícita; cancelar preserva a viagem; confirmar só remove viagem de que a pessoa seja proprietária, e uma chamada não autorizada é recusada pelo backend.
- **Rastreabilidade pendente:** os testes desses critérios devem ser adicionados junto da implementação paralela. Nenhum teste automatizado desta revisão os cobre.

## Limites conhecidos

- Datas, taxas, tarifas, distâncias, horários, endereços, reservas e links são inseridos pela pessoa usuária; não há integração de mapas, geocodificação, dados de transporte ou câmbio.
- Dados iniciais não são fontes de viagem verificadas.
- Convites não disparam email automático; o compartilhamento do link é manual.
- Documentos são apenas referências e notas; arquivos não são enviados para Storage.
- Conteúdo compartilhado usa um documento JSONB versionado, e não tabelas por cada registro.
- Não há tela de seleção para alternar entre várias viagens compartilhadas; a sessão carrega a viagem ativa local ou a primeira viagem disponível. Criar e aceitar convite são ações de configuração quando a conta ainda não tem viagem.
- Testes de integração exigem Docker e Supabase CLI local; não usam URL, chave, conta nem dados de produção.

## Matriz de rastreabilidade

| Critério | Teste automatizado |
|---|---|
| AC-NAV-01 | `src/lib/routes.test.js` |
| AC-LOCAL-01, AC-VISAO-01, AC-ROTEIRO-01, AC-LUGARES-01, AC-HOSPEDAGEM-01, AC-TRANSPORTE-01, AC-ORCAMENTO-01, AC-RESERVA-01, AC-CHECKLIST-01, AC-DOCUMENTOS-01, AC-PDF-01 | `src/App.test.jsx` |
| AC-AUTH-01 | `src/AuthPanel.test.jsx` |
| AC-BD-01, AC-BD-02, AC-BD-03, AC-BD-04 | `tests/integration/shared-trips.test.js` |
| AC-NAV-02, AC-CRONO-01, AC-CRONO-02, AC-CLOUD-01, AC-CLOUD-02, AC-CLOUD-03 | Verificação manual ou ponta a ponta; não cobertos pelos testes automatizados atuais |
| AC-GESTAO-01, AC-GESTAO-02, AC-GESTAO-03, AC-GESTAO-04 | Feature em desenvolvimento; implementação e testes pendentes |
