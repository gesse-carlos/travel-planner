# Rota no celular

Use apenas as linhas que afetem a tarefa. Este é um roteiro de avaliação. Os critérios vigentes do projeto prevalecem. Descreva testes futuros sem executá-los durante a revisão documental.

## Comece pelo que a pessoa precisa fazer

| Situação com dados fictícios | O que observar | Referências do Rota |
| --- | --- | --- |
| Abrir o roteiro pelo menu e voltar à visão geral | O nome da viagem continua identificável. Abrir transfere o foco, o menu fechado sai da navegação por teclado e fechar devolve o foco ao acionador. Seleção, fundo e Escape fecham o menu. O histórico continua funcional. | AC-NAV-01, AC-NAV-02, AC-NAV-05 |
| Encontrar o passeio de amanhã e mudar sua ordem | Data selecionada, horário e destino são fáceis de relacionar. Reordenar tem alternativa ao arraste. Trocar o mês mantém uma data visível. Trocar de viagem reinicia o contexto. | AC-ROTEIRO-01, AC-ROTEIRO-02 |
| Incluir um bate-volta ou um voo na etapa | Distinguir deslocamento de estadia antes de confirmar. Conferir a ordem e o saldo de dias sem atribuir dias extras ao voo ou ao bate-volta. | AC-CRONO-07, AC-CRONO-11, AC-CRONO-12 |
| Favoritar um lugar com nome longo | É possível distinguir o botão de favorito da edição e da remoção. O estado tem nome acessível e o registro continua disponível. | AC-LUGARES-01 |
| Corrigir uma reserva com teclado aberto | O campo em edição, o erro e a ação para salvar continuam alcançáveis. Conferir o registro ativo, o cancelamento, o bloqueio durante a gravação e o retorno do foco. | AC-RESERVA-01, AC-RESERVA-02, AC-DIALOGO-01 |
| Conferir gastos após uma alteração | Rótulo, sinal, moeda e valor permanecem juntos. Conferir totais em reais na visão geral e no orçamento. Não ocultar a situação dos valores legados. | AC-NAV-06, AC-ORCAMENTO-01, AC-ORCAMENTO-06 |
| Entender se uma alteração ficou salva | Distinguir salvamento local, envio pendente, sucesso e conflito. Avisos importantes continuam perceptíveis com o menu fechado. Não prometer sincronização antes de confirmação. | AC-CLOUD-02, AC-CLOUD-04, AC-BD-02 |

## Pontos de controle

- **Identidade.** Em `src/assets/styles.css`, confira a função de `--ink`, `--muted`, `--paper`, `--wash` e `--green` antes de propor outra cor. No tema escuro, respeite os papéis de fundo, superfície e realce. Para navegação e foco, consulte `src/components/AppLayout.jsx` e `src/shared/ui/Dialog.jsx` conforme o fluxo.
- **Composição.** Priorize a informação que orienta a decisão. Em uma linha de atividade, reúna horário, nome e destino. Dê espaço para nomes longos. Se a tabela exigir duas dimensões, mantenha contexto e rolagem na região da tabela. Evite rolagem horizontal da página inteira.
- **Toque.** Prefira área acionável de 44 × 44 pixels CSS em ações frequentes. Na WCAG 2.2 AA, o critério 2.5.8 usa 24 × 24 pixels CSS com condições e exceções, incluindo espaçamento. Meça o alvo inteiro, não apenas o desenho do ícone. Separe ações destrutivas e ofereça alternativa a gestos complexos e ao uso do mouse.
- **Teclado e leitura.** Confira ordem lógica, foco visível e desobstruído, rótulos persistentes, nomes de botões, mensagens anunciáveis e ausência de dependência exclusiva de cor. No diálogo ativo, Tab e Shift+Tab devem circular dentro dele. Considere zoom de texto a 200%, redução de movimento e leitura por tecnologia assistiva.
- **Cor.** Confira os dois temas e os estados normal, selecionado, em foco e de erro. Como referência AA, verifique contraste de 4,5 para 1 em texto comum e 3 para 1 em texto grande e nos elementos visuais necessários para identificar controles e estados, observadas as exceções. Meça no fundo efetivo. Respeite `AC-TEMA-01` e `AC-TEMA-02`.
- **Espaço útil.** Observe se o controle de tema, avisos, teclado virtual, bordas seguras e barras do navegador encobrem campos, botões ou o último item. Cheque pouca altura e orientação horizontal. A interface precisa aceitar ampliação pelo usuário.

## Matriz de evidências sugerida

| Contexto | Evidência procurada |
| --- | --- |
| 320 e 360 px de largura | Conteúdo sem corte, texto longo, calendário, botões próximos e menu. |
| 390 px e celular real | Percurso com uma mão, teclado aberto, erro recuperável e retorno ao ponto de edição. Distinguir dispositivo físico de emulação. |
| 780 e 781 px | Transição no limite atual do menu. Ao mudar a largura com o menu aberto, verificar foco, sobreposição e disponibilidade da navegação. Confirmar o limite no CSS vigente. |
| 1280 × 720 e altura de 560 px | Perfil, seleção de viagem e rolagem da barra lateral acessíveis. Conferir `AC-NAV-04`. |
| Impressão, se afetada | Preservar a apresentação clara e verificar se os controles interferem na leitura do conteúdo. Conferir `AC-LAYOUT-01`, `AC-TEMA-01` e `AC-PDF-03`. |

Para cada observação relevante, identifique a fonte, a largura e o tema conhecidos. Registre limites da evidência. Uma captura estática não demonstra retorno de foco nem comportamento do teclado virtual.

## Exemplo de hipótese

Se a confirmação de salvamento estiver na barra lateral e a barra superior a ocultar no celular, o viajante pode repetir a edição por dúvida. Verifique se existe outro aviso visível ou anunciado antes de recomendar uma mudança. O resultado esperado é distinguir gravação pendente, sucesso e falha sem reabrir o menu nem duplicar ações.
