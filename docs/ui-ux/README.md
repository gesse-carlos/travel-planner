# Memória das auditorias de UI/UX do Rota

**Implementação encerrada com 5 de 5 unidades integradas.** Consulte os
[merges e resultados do CI](progress.md) e as [validações pendentes](progress.md#validações-pendentes).
O [plano e as cinco fichas](roadmap.md), a [política de execução](execution-policy.md)
e as [recomendações de modelo](model-policy.md) registram o escopo do ciclo.

**Rodada de investigação encerrada com 16 de 16 itens examinados.**
Alguns tiveram cobertura parcial. A matriz abaixo preserva as observações
anteriores à implementação, inclusive os fluxos que já funcionavam.

O [diagnóstico inicial oficial](diagnostico-inicial.md) registra UX-01 a UX-12
na base do PR #94. A revisão documental com a rota-design v2 acrescentou quatro
candidatos provisórios, NOVO-RD-01 a NOVO-RD-04. As observações abaixo usam a
[base do PR #95](https://github.com/gesse-carlos/travel-planner/commit/7f9f6ed65bd2709b633316dbc8bbc1c922da7d69).
P0 a P3 indicam a ordem das investigações. A prioridade original e os critérios
de aceite permanecem no diagnóstico.

## Matriz de evidências

| Bloco | ID | O que se observou | O que ainda verificar ou preservar |
| --- | --- | --- | --- |
| P0 | [UX-01](evidencias/p0.md#ux-01) | Confirmação de salvamento oculta no menu fechado. O alerta de falha local funcionou em simulação. | Estados pendente, salvo, erro e conflito no celular. |
| P0 | [UX-02](evidencias/p0.md#ux-02) | Datas invertidas rejeitadas. Mensagem fora do diálogo e oculta no celular. | Erro no campo, anúncio, foco e rascunho. |
| P0 | [UX-03](evidencias/p0.md#ux-03) | Cada dia do calendário expôs só o número. | Data completa, seleção e atividade com leitor de tela. |
| P0 | [NOVO-RD-01](evidencias/p0.md#novo-rd-01) | Realocação pela edição preservou o rascunho e devolveu o foco ao diálogo anterior. | Utilidade de voltar ao campo específico. |
| P1 | [UX-05](evidencias/p1.md#ux-05) | Dois controles com menos de 24 px de altura. | Espaçamento e exceções aplicáveis a cada alvo. |
| P1 | [UX-06](evidencias/p1.md#ux-06) | Fonte de 12 px no formulário de viagem. Ações alcançáveis no ensaio. | Texto a 200%, rolagem e teclado virtual. |
| P1 | [UX-07](evidencias/p1.md#ux-07) | Painel de viajantes funcionou. Histórico compartilhado teve cobertura parcial. | Retorno de foco no componente real de histórico. |
| P1 | [UX-10](evidencias/p1.md#ux-10) | Nome longo cortado no topo a 320 px, sem colisão nessa amostra. | Identificação da viagem nas demais páginas. |
| P1 | [UX-11](evidencias/p1.md#ux-11) | Indício de perda de foco ao retornar a 780 px. | Foco e largura nos dois sentidos da transição. |
| P1 | [NOVO-RD-02](evidencias/p1.md#novo-rd-02) | Abas de Transportes sem relação com painel e sem navegação por setas. | Semântica, teclado e tecnologia assistiva. |
| P2 | [UX-04](evidencias/p2.md#ux-04) | Destaque visual presente, botão ativo sem `aria-current`. | Identificação da página dentro do menu. |
| P2 | [UX-08](evidencias/p2.md#ux-08) | Concluir, editar e remover foram independentes nos cenários testados. | Preservar a contagem e conferir os nomes acessíveis. |
| P2 | [UX-09](evidencias/p2.md#ux-09) | Títulos e rota truncados. | Distinguir nomes com prefixos iguais antes da escolha. |
| P2 | [UX-12](evidencias/p2.md#ux-12) | Filtro simples funcionou. A página excedeu 781 px em Transportes e Orçamento. | Combinar filtros e separar rolagem da tabela e da página. |
| P2 | [NOVO-RD-03](evidencias/p2.md#novo-rd-03) | Inventário com 1.946 observações de controles. | Comparar ações equivalentes por função e estado. |
| P3 | [NOVO-RD-04](evidencias/novo-rd-04.md) | Contraste insuficiente em quatro usos de texto e no contorno de foco no tema claro. | Repetir foco com seleção, verificar a barra escura e completar os estados de alerta. |

## NOVO-RD-04

O [PR #96](https://github.com/gesse-carlos/travel-planner/pull/96) registrou
15 itens investigados. A [medição de contraste](evidencias/novo-rd-04.md)
completou a P3 com 50 capturas nos temas claro e escuro. A cobertura é
parcial e há falhas confirmadas. A [P3 local](evidencias/p3-local.md) foi
um experimento separado sobre UX-04, UX-09, UX-11 e UX-12. Seus resultados
continuam restritos àquela cópia.

## Como comparar revisões

- Comece pelo ID da tarefa. Confronte o SHA, o cenário, a largura, o tema e o meio de interação com a nova evidência. Um resultado parcial mantém em aberto o que ficou sem teste.
- Preserve esta referência histórica. Em uma atualização autorizada, acrescente a nova base, o ID, a fonte, o resultado, a decisão e a pendência. Para registrar uma correção integrada, cite o PR ou commit integrado e a verificação correspondente.
- Os registros resumem ensaios com dados fictícios. Toque simulado, DOM e árvore de acessibilidade têm limites. Permanecem pendentes testes em aparelho físico e com tecnologia assistiva real.
- As páginas incluem medições e capturas selecionadas para consulta sem acesso a outras conversas. Os arquivos de origem ficam identificados por nome e SHA-256. ZIPs, scripts, HTML, dados brutos e prompts de execução ficam fora do repositório.
