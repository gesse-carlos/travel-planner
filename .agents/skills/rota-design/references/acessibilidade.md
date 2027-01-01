# Acessibilidade e WCAG 2.2

Associe cada observação a um comportamento e ao critério aplicável. A verificação de um componente não certifica conformidade da página ou do produto.

## RD-ACE-01

**Nome, estado e contexto.** Verifique se o dia do roteiro comunica a data completa, se está selecionado e se tem atividades. A seção atual precisa ser identificável sem a classe de cor. Em checklists, o rótulo da caixa deve ter escopo inequívoco.

**Como verificar.** Prever leitura por tecnologia assistiva de dois dias com o mesmo número em meses distintos e de duas tarefas vizinhas. Separar o nome esperado da fala efetivamente observada.

## RD-ACE-02

**Percurso por teclado.** Considere ordem lógica, foco visível e saída. No diálogo modal ativo, Tab e Shift+Tab circulam dentro dele. Ao fechar, o foco volta à origem ou ao diálogo anterior. Respeite o bloqueio durante gravação.

**Como verificar.** Percorrer abertura, correção, confirmação sobreposta e retorno. Registrar o destino após Escape e o que ocorre se o acionador desaparece. Um popover não modal tem outro contrato.

## RD-ACE-03

**Erros e mensagens de estado.** Localize a descrição do erro e a sugestão pertinente junto ao campo. Para salvamento sem mudança de foco, procure um aviso identificável por tecnologia assistiva. Evite que o mesmo evento seja anunciado em duplicidade.

**Como verificar.** Contrastar valor inválido, falha ao gravar e conflito. Conferir se a pessoa entende a causa, conserva os dados e encontra o próximo passo com o menu fechado.

## Como interpretar a referência normativa

Relacionar cada observação ao princípio pertinente e à versão WCAG 2.2. A [matriz](rastreabilidade.md) indica os critérios a investigar. Se não houver relação normativa, declarar que a recomendação é de produto ou de acabamento.

| Princípio | Pergunta no Rota | Evidência útil |
| --- | --- | --- |
| Perceptível | Dá para reconhecer total, erro e seleção sem depender da cor? | Contraste no fundo efetivo, texto alternativo, relação entre dados e rótulos. |
| Operável | É possível concluir sem gesto preciso, sair do painel e localizar o foco? | Sequência de teclas, dimensões da área ativa, alternativa a arraste e destino final. |
| Compreensível | A pessoa sabe por que uma reserva falhou e como recuperar? | Causa, sugestão pertinente, rótulo e manutenção dos campos válidos. |
| Robusto | O estado da ação está disponível à tecnologia assistiva? | Nome, função e valor expostos, anúncio sem troca indevida de foco. |

Distinguir semântica declarada, árvore de acessibilidade e fala observada. Não inferir as duas últimas apenas do JSX. Para senha ou convite, consultar os controles de acesso aplicáveis sem usar dados reais.

[Fontes e relação com os achados](rastreabilidade.md#ace) · [Método de revisão](metodologia-auditoria.md)
