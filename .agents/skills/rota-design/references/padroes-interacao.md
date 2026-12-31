# Padrões de interação

Escolha o padrão conforme a tarefa e o comportamento esperado. Preserve rotas diretas, navegação pelo histórico, edição local e mecanismos de recuperação.

## RD-INT-01

**Painéis não modais e diálogos.** No histórico e nos participantes, identifique acionador, nome, indicação de expansão e meio de saída. Um painel não modal permite continuar no restante da página. Um diálogo modal restringe a interação ao conteúdo ativo.

**Como verificar.** Testar mentalmente o percurso e especificar verificação por teclado. É possível alcançar o conteúdo sem salto ilógico? Escape permite voltar? Um clique fora respeita o novo destino de foco? Não exigir aprisionamento de foco em todo painel.

## RD-INT-02

**Filtros e tabelas responsivas.** Em transportes, tornar perceptíveis filtros ativos, resultado e recuperação quando a busca retorna zero. Em orçamento, comparar tabela com cabeçalho identificável e cartões com rótulos explícitos. Manter a função de comparação entre linhas.

**Como verificar.** Simular dois filtros, limpar um e depois todos. Conferir estado selecionado, contagem e foco. Comparar dois viajantes com números longos sem perder cabeçalhos, ressalvas ou acesso à edição.

## RD-INT-03

**Calendário e controles compostos.** Em calendário, identificar mês e ano, data, seleção e atividade. Em checklist, concluir, editar e remover devem ser ações independentes, com nome inequívoco. Preserve o estado quando uma ação for cancelada.

**Como verificar.** Comparar o último dia do mês com o primeiro do seguinte. Propor navegação pelo padrão efetivamente usado. No checklist, verificar se editar, cancelar e remover afetam apenas o registro correto e se o contador corresponde à ação.

[Fontes e relação com os achados](rastreabilidade.md#int) · [Método de revisão](metodologia-auditoria.md)
