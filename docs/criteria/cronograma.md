# Cronograma de destinos — critérios de aceite

<!-- criteria-area: cronograma -->
<!-- criteria-scope: src/pages/Schedule.jsx, src/lib/stops.js, src/components/AllocationModal.jsx, src/App.jsx, src/components/TripPrintDocument.jsx -->

## Critérios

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
- **AC-CRONO-09 — Países e cidades europeus:** país e cidade de destino, hospedagem e atividade são selecionados em listas dependentes limitadas à Europa; a fonte pública é cacheada em memória e, quando indisponível, usa o conjunto local conhecido sem bloquear o formulário. Dados antigos ou fora da lista permanecem preservados na edição e leitura, inclusive cidades e países que não existam mais no catálogo atual. **Automatizado:** `src/App.test.jsx` e `src/data/locationData.js`.
- **AC-CRONO-10 — Trecho de voo:** somente etapas do tipo voo/transporte mostram o campo de trecho textual, disponível na criação e edição; etapas antigas sem esse campo permanecem compatíveis. O valor informado é exibido no cronograma e na impressão e é armazenado junto ao estado da viagem para manter a sincronização compartilhada sem migration. **Automatizado:** `src/App.test.jsx` e `src/components/TripPrintDocument.test.jsx`.

## Matriz de rastreabilidade

| Crit?rio | Teste automatizado |
|---|---|
| AC-CRONO-01, AC-CRONO-04, AC-CRONO-05 | `src/lib/stops.test.js`; `src/App.test.jsx` |
| AC-CRONO-06 | `src/lib/stops.test.js`; `src/App.test.jsx` |
| AC-CRONO-07 | `src/App.test.jsx` |
| AC-CRONO-08 | `src/App.test.jsx`; `src/lib/stops.test.js`; `src/lib/stayDates.test.js` |
| AC-CRONO-09 | `src/App.test.jsx`; `src/data/locationData.js` |
| AC-CRONO-10 | `src/App.test.jsx`; `src/components/TripPrintDocument.test.jsx` |
| AC-CRONO-03 | `src/lib/stops.test.js` |
| AC-CRONO-02 | Verificação manual ou ponta a ponta; não cobertos pelos testes automatizados atuais |
