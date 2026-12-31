# Ergonomia no celular

Comece com uma viagem fictícia, uma mão livre e uma tarefa que exige atenção. Preserve nomes de ações e alternativas ao toque de precisão.

## RD-MOB-01

**Alcance e alvo.** Compare o acionador de favorito com editar e remover. Prefira 44 × 44 pixels CSS para ações frequentes. Para o mínimo AA, considere 24 × 24 e as condições do critério 2.5.8.

**Como verificar.** Procure uma medida da região que responde ao toque. Se faltar, deixe-a pendente. Proponha ensaios em aparelho com uma mão de cada vez e registro de toques acidentais. Um ícone de 27 px pode ter um alvo maior.

## RD-MOB-02

**Gestos e precisão.** Reordenar uma atividade ou abrir uma alternativa de transporte deve ser viável sem arrastar com precisão nem depender de passar o ponteiro.

**Como verificar.** Compare a mesma operação por toque simples e por teclado. Se o fluxo usar arraste, procure ações equivalentes de subir e descer. Confira ordem, data e posição do foco.

## RD-MOB-03

**Teclado e limite visível.** Ao editar o último campo de uma reserva, considere teclado, barras do navegador, área segura, seletor de tema e avisos fixos. Planeje espaço de rolagem até o final do diálogo.

**Como verificar.** Em retrato e paisagem, localizar campo, erro, salvar e cancelar. Registrar se algo fica coberto, se rolar resolve e como se retorna ao registro. A abertura do teclado exige aparelho real.

## Sete jornadas iniciais

Use dados fictícios. Os IDs da documentação do Rota indicam os comportamentos a preservar. Os exercícios descrevem verificações futuras.

| Situação com dados fictícios | O que observar | Referências do Rota |
| --- | --- | --- |
| Abrir o roteiro pelo menu e voltar à visão geral | O nome da viagem continua identificável. Abrir transfere o foco, o menu fechado sai da navegação por teclado e fechar devolve o foco ao acionador. Seleção, fundo e Escape fecham o menu. O histórico continua funcional. | AC-NAV-01, AC-NAV-02, AC-NAV-05 |
| Encontrar o passeio de amanhã e mudar sua ordem | Data selecionada, horário e destino são fáceis de relacionar. Reordenar tem alternativa ao arraste. Trocar o mês mantém uma data visível. Trocar de viagem reinicia o contexto. | AC-ROTEIRO-01, AC-ROTEIRO-02 |
| Incluir um bate-volta ou um voo na etapa | Distinguir deslocamento de estadia antes de confirmar. Conferir a ordem e o saldo de dias sem atribuir dias extras ao voo ou ao bate-volta. | AC-CRONO-07, AC-CRONO-11, AC-CRONO-12 |
| Favoritar um lugar com nome longo | É possível distinguir o botão de favorito da edição e da remoção. O estado tem nome acessível e o registro continua disponível. | AC-LUGARES-01 |
| Corrigir uma reserva com teclado aberto | O campo em edição, o erro e a ação para salvar continuam alcançáveis. Conferir o registro ativo, o cancelamento, o bloqueio durante a gravação e o retorno do foco. | AC-RESERVA-01, AC-RESERVA-02, AC-DIALOGO-01 |
| Conferir gastos após uma alteração | Rótulo, sinal, moeda e valor permanecem juntos. Conferir totais em reais na visão geral e no orçamento. Não ocultar a situação dos valores legados. | AC-NAV-06, AC-ORCAMENTO-01, AC-ORCAMENTO-06 |
| Entender se uma alteração ficou salva | Distinguir salvamento local, envio pendente, sucesso e conflito. Avisos importantes continuam perceptíveis com o menu fechado. Não prometer sincronização antes de confirmação. | AC-CLOUD-02, AC-CLOUD-04, AC-BD-02 |

### Como relatar uma hipótese

Se o topo ocultar a confirmação e o menu estiver fechado, há risco de repetição da edição. Procure outros avisos no conteúdo antes de concluir que faltou retorno. O comportamento esperado é distinguir gravação pendente, sucesso e falha sem reabrir o menu nem duplicar ações. Ver também [microinterações](microinteracoes.md).

[Fontes e relação com os achados](rastreabilidade.md#mob) · [Método de revisão](metodologia-auditoria.md)
