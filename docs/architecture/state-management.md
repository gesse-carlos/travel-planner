# Estado e sincronização da viagem

## Ponto de partida

Em `01b3984`, `App.jsx` mantém o documento em estado React e acompanha versão,
viagem e gravações também em referências. O navegador guarda a cópia local em
`rota-trip-planner-v1`, a seleção em `rota-trip-planner-active-trip-v1` e uma
pendência em `rota-trip-planner-pending-sync-v1`. Essa última chave é comum a
todas as viagens. Uma gravação pode apagar o rascunho de outra.

## Responsabilidades previstas para a Onda 1

| Responsável | Estado e limites |
| --- | --- |
| Sessão | Distinguir carregamento, modo local e conta autenticada. Suspender edições ao sair. Se a saída falhar, preservar a origem anterior. |
| Seleção de viagem | Resolver lista, viagem e permissões por conta. Invalidar operações anteriores e reiniciar a edição ao trocar de conta ou viagem. |
| Armazenamento | Isolar a seleção por conta e a pendência por conta e viagem. Preservar conteúdo legado de origem incerta, sem enviá-lo automaticamente. |
| Modelo | Aplicar uma ação sobre a versão atual do documento. Manter totais, saldos e conflitos de datas como cálculos derivados. |
| Sincronização | Distinguir versão confirmada pelo servidor, revisão local e revisão em trânsito. Expor conflito e falhas à interface. |
| Consultas | Compartilhar participantes entre orçamento e visão geral. Invalidar por identidade e oferecer nova tentativa em caso de erro. |
| Página ou diálogo | Manter mês, filtros, campos modificados e valores de abertura. Descartar estado de interface ao mudar de viagem. |

A ausência de cópia local permite iniciar a demonstração. JSON inválido ou
falha de acesso exigem recuperação sem sobrescrever o original. Importar a
cópia para uma viagem compartilhada exige uma escolha explícita.

## Transições a verificar

1. Uma edição identifica a origem e incrementa a revisão local. Antes do envio,
   persistir o rascunho com sua versão base. Aguardar 500 ms e manter no máximo
   uma gravação em trânsito por fluxo de sincronização.
2. A resposta da RPC e o eco Realtime da mesma gravação podem chegar em
   qualquer ordem. Confirmar uma única vez, sem regredir a versão. Se a revisão
   2 surgiu durante o envio da 1, confirmar a 1 deve agendar a 2 e preservar
   sua pendência. Limpar apenas a revisão confirmada.
3. Se outra pessoa avançar a versão sem edição local, adotar a atualização.
   Com pendência, inclusive restaurada após recarregar, preservar o rascunho e
   sinalizar conflito. A exportação deve refletir a última edição. Descartar o
   rascunho apenas por escolha explícita.
4. Se a rede falhar, manter a pendência e permitir nova tentativa. Respostas
   de uma sessão encerrada não podem alterar outra viagem nem limpar sua cópia.
5. Ao confirmar um formulário, aplicar somente os campos editados ao registro
   atual. Exigir revisão se o registro desapareceu ou o mesmo campo mudou.
   Testar também mudanças remotas em campos diferentes.

Consulte o [progresso](../refactoring/progress.md) para saber quais garantias
já foram verificadas. Os critérios de [conta](../criteria/conta-colaboracao.md)
e [dados locais](../criteria/visao-geral.md) descrevem o comportamento esperado.
