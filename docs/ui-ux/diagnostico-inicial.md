# Diagnóstico inicial oficial de UI/UX do Rota

O primeiro diagnóstico de UI/UX do Rota é a **Auditoria documental completa de UI/UX**, com prioridade para celulares. Este registro em Markdown preserva o escopo, os identificadores, as prioridades e os limites do relatório entregue pelo responsável pelo projeto. É a referência para comparar revisões posteriores.

| Origem | Identificação |
| --- | --- |
| Documento | `rota-auditoria-ui-ux-mobile.pdf`, sete páginas, 65.225 bytes |
| SHA-256 do PDF recebido | `544f3ada4640c487f84e419f2ba84b950ea3d08560fce4008dfdeff397ba6876` |
| Base auditada | [`e3fc666e88956b6007f33e79adf114c752276661`](https://github.com/gesse-carlos/travel-planner/tree/e3fc666e88956b6007f33e79adf114c752276661), merge do [PR #94](https://github.com/gesse-carlos/travel-planner/pull/94) |
| Alcance | Leitura da documentação, critérios, componentes, páginas e CSS. Sem execução do aplicativo, navegador, aparelho real ou Supabase remoto. |

O PDF é a fonte primária. Esta síntese corrige quebras de palavras e condensa as tabelas. As referências a arquivos e linhas correspondem ao commit auditado. A v2 da skill foi criada depois do diagnóstico. Suas regras aparecem na [matriz de rastreabilidade](../../.agents/skills/rota-design/references/rastreabilidade.md).

## Leitura dos achados

O maior risco apontado foi perder a confirmação de uma ação ou a explicação de um erro no celular. A análise reconheceu uma identidade visual coerente, foco controlado nos diálogos e mecanismos de recuperação já existentes. Preservar esses pontos ao analisar alternativas.

A coluna de evidência abaixo resume as páginas 3–4, seção 4. **Código** identifica uma propriedade observável no código ou CSS. O impacto de uso só pode ser confirmado com evidência adicional. **Hipótese** indica que a própria ocorrência precisa de reprodução. As propostas são possibilidades de melhoria. Os IDs de aceite relacionados indicam o que proteger e não certificam descumprimento.

| ID | Prioridade original | Evidência na base | Próxima verificação ou proposta do relatório | Critérios relacionados |
| --- | --- | --- | --- | --- |
| UX-01 | Alta | Código · `AppLayout.jsx:57,96` e `styles.css:478–480`. O indicador do topo é ocultado até 780 px e a barra lateral pode estar fechada. | Distinguir salvo, salvando, pendente, falha e conflito com menu fechado. Avaliar faixa de estado e anúncio acessível. | AC-CLOUD-04, AC-CLOUD-02 |
| UX-02 | Alta | Código · `App.jsx:401,613–615,949–963`. Validações enviadas ao aviso do topo podem ficar fora do diálogo. | Localizar o erro junto ao campo e dentro do diálogo. Verificar se é possível corrigir sem perder o rascunho. | AC-RESERVA-02, AC-CRONO-07, AC-DIALOGO-01 |
| UX-03 | Alta para acessibilidade | Código · `Itinerary.jsx:64`, `styles.css:331–335`. O número do dia não comunica por si só data, seleção e presença de atividades. | Conferir nome completo, seleção, atividade, teclado e tamanho das células. | AC-ROTEIRO-01 |
| UX-04 | Média | Código · `NavContent.jsx:5–8`. O estado ativo usa classe visual sem `aria-current`. | Identificar a página atual também por tecnologia assistiva e preservar o destaque. | AC-NAV-02 |
| UX-05 | Média | CSS · `styles.css:89,269,302,328,331`. Ícones de 40 px, botões de 32 px, favorito de 27 px e dias com largura variável. | Medir a região clicável e os intervalos. Considerar 44 px como meta de conforto e avaliar separadamente o critério 2.5.8. | AC-NAV-02, AC-LAYOUT-01 |
| UX-06 | Média | CSS · `styles.css:373–380`. Campos de diálogo com 12 px frente a 16 px no acesso. Efeito no navegador pendente. | Comparar a legibilidade a 16 px com o teclado aberto e verificar zoom e alcance do último campo. | AC-DIALOGO-01 |
| UX-07 | Média | Código · `TripChangeHistory.jsx:48–65` e `TripParticipants.jsx:31–45`. Foco e fechamento dos painéis variam. | Verificar abertura, Escape, clique externo e destino do foco conforme o tipo de painel. Avaliar comportamento compartilhado. | AC-HIST-01, AC-VISAO-01 |
| UX-08 | Média | Código · `Checklist.jsx:15`. O rótulo da tarefa contém ações de edição e remoção. | Separar caixa, texto e botões. Conferir que editar ou remover não alterna a conclusão. | AC-CHECKLIST-01 |
| UX-09 | Média | CSS · `Overview.jsx:16,22` e `styles.css:153,181,225`. Reticências em rota, destinos e próximos itens. Impacto pendente. | Testar nomes com prefixos idênticos. Permitir leitura completa antes de escolher. | AC-NAV-05, AC-VISAO-01 |
| UX-10 | Potencialmente alta | Hipótese · `styles.css:468–481` e `AppLayout.jsx:80–96`. O topo pode ficar congestionado a 320–360 px. | Medir colisões entre viagem, histórico, menu e exportação. Se confirmado, avaliar agrupamento de ações. | AC-LAYOUT-01, AC-NAV-02 |
| UX-11 | Média | Hipótese · `AppLayout.jsx:105–125` e `styles.css:454–480`. Risco na mudança entre menu sobreposto e barra fixa. | Atravessar 780 e 781 px nos dois sentidos com o menu aberto e conferir foco, fundo e acesso à navegação. | AC-NAV-02, AC-NAV-04 |
| UX-12 | Média | Hipótese · `Transport.jsx:114–132` e `styles.css:251–253,319,566–568,615–626`. Filtros e tabelas podem exigir esforço excessivo. | Comparar filtros recolhíveis e apresentação em lista com a tabela atual, mantendo todos os campos e a comparação. | AC-TRANSPORTE-03, AC-ORCAMENTO-01, AC-LAYOUT-01 |

Na leitura de UX-01 e UX-02, separar o indicador do topo dos alertas de recuperação no conteúdo (`App.jsx:1125–1134`, seção 7 do PDF). Uma mensagem oculta não prova que todos os erros sejam invisíveis. Para UX-09, a evidência de truncamento vem do CSS. Nenhuma captura de tela foi produzida na auditoria.

## Inventário inicial

As seções 3 e 5–8 do PDF, páginas 2–5, também cobrem situações sem ID próprio. Esta coluna de verificação orienta a revisão complementar.

| Tela ou fluxo | Ponto a preservar e questão pendente |
| --- | --- |
| Estrutura, menu e topo | Preservar foco e histórico. Verificar estado de gravação, página ativa e transição de largura. |
| Visão geral | Preservar viagem, datas e resumo. Identificar a próxima ação e distinguir viagens com nomes longos entre muitos blocos. |
| Cronograma | Preservar regras, duração e avisos. Conferir cabeçalho, datas e ações durante a rolagem interna. |
| Roteiro diário | Manter ordenação e deslocamentos. Verificar a seleção do calendário com pouca altura e teclado. |
| Lugares e atividades | Distinguir favorito, editar e remover com nomes longos e sem depender de cor. |
| Hospedagens | Manter ajuste junto ao conflito. Conferir notas extensas, cidade e teclado aberto. |
| Transportes | Distinguir trechos e alternativas. Manter filtros aplicados e a ação de limpar acessíveis. |
| Orçamento | Preservar totais em reais e registros legados. Na tabela de mínimo de 720 px, conferir associação entre moeda, viajante e estado. |
| Reservas | Verificar cartões com datas incompletas, lista vazia e ações para nomes longos. |
| Checklists | Preservar contagem e progresso. Conferir independência entre concluir, editar e remover, inclusive na lista vazia. |
| Documentos e notas | Manter aviso de privacidade e limites sobre upload. Conferir textos longos, links externos e remoção. |
| Autenticação e configuração | Comparar campos de 16 px e botões de 48 px. Avaliar cópia de convite e erros com teclado aberto. |
| Diálogos e sobreposições | Preservar ciclo de foco, Escape, bloqueio durante gravação e retorno em diálogos sobrepostos. Verificar margens seguras, rolagem e ações finais. |
| Recuperação e conflito | Preservar download e escolha explícita. Verificar ordem de leitura e alcance das ações a 320 px. |
| Impressão | Preservar documento próprio e legenda. Verificar paginação, notas extensas e tema claro. |

## Como usar este registro

A seção 9, páginas 5–6, identifica [dez lacunas da primeira skill](../../.agents/skills/rota-design/references/rastreabilidade.md#lacunas-do-diagnóstico). A seção 10 propõe cinco fases, em ordem. Elas não autorizam trabalho funcional.

1. **Fase 0** · Documentar situações, estados e critérios por largura.
2. **Fase 1** · Priorizar confirmação de salvamento, validação, falhas, conflitos, calendário, navegação ativa e toque.
3. **Fase 2** · Analisar formulários, teclado, pouca altura, painéis e checklist.
4. **Fase 3** · Rever nomes extensos, orçamento, filtros, rolagem e densidade da visão geral.
5. **Fase 4** · Avaliar um sistema leve de estilos e componentes, contraste, estados, microinterações e redução de movimento.

Permanecem pendentes os ensaios da seção 11. Usar a [matriz de larguras](../../.agents/skills/rota-design/references/responsividade.md) nos dois temas, em navegador e aparelho real, com rotação, teclado virtual, texto a 200%, leitor de tela, foco, impressão, contraste efetivo e estados de rede, conflito e recuperação em ambiente isolado. A skill apenas especifica as verificações.

Preservar as decisões da seção 12, páginas 6–7. Manter rotas e histórico, identidade verde e creme, tema escuro, diálogo compartilhado, separação entre cópia local, conta e viagem compartilhada, salvamento explícito, recuperação de conflitos, impressão própria e preenchimento manual de mapas, tarifas, horários e câmbio. Preservar funcionalidades e critérios existentes. Nenhum acesso ao Supabase remoto.

Em revisões futuras, manter este retrato histórico. Registrar à parte o SHA comparado, ID original, nova evidência, decisão e pendências. Revalidar só o que mudou ou ficou sem evidência. Uma melhoria na documentação da skill não resolve os achados do aplicativo.
