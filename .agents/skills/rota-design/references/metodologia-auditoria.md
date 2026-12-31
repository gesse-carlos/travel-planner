# Método de revisão documental

O resultado é entregue na conversa. A análise usa as fontes disponíveis em leitura. As medições e ensaios citados nos guias são protocolos para outra avaliação autorizada ou para interpretar evidências já fornecidas.

## Escolha do escopo

- **Uma tarefa.** Nomear o contexto, quem pode agir, a ação e o sinal de conclusão. Selecionar apenas linhas pertinentes da planilha e módulos diretamente envolvidos.
- **Revisão complementar.** Comparar o [diagnóstico oficial](../../../../docs/ui-ux/diagnostico-inicial.md) com a revisão disponível. Priorizar lacunas, mudanças e riscos com evidência nova. Para cada UX retomado, indicar se a evidência permanece, mudou ou está pendente. Não reclassificar silenciosamente o original.
- **Revisão ampla solicitada.** Cobrir as 15 entradas do inventário inicial e telas adicionais no escopo. Consolidar os 17 critérios uma vez, por referência às telas e aos achados pertinentes. Não repetir uma tabela completa por componente.

Se faltar a versão analisada, informar a limitação. Não atribuir automaticamente à versão atual as linhas do diagnóstico original.

## Classificação

Registre **certeza** e **prioridade** de forma independente. Se o guia indicar medição ou interação, use evidência já disponível ou descreva o ensaio como pendente. Isso inclui verificações por teclado, tecnologia assistiva, navegador e aparelho real.

| Certeza | O que autoriza afirmar |
| --- | --- |
| Comprovado | O artefato citado sustenta diretamente aquela afirmação. Especificar se a prova vem de código, captura, medição ou reprodução. |
| Hipótese | Há uma causa plausível e falta observar o efeito. Formular uma condição que possa refutar a hipótese. |
| Preferência | Existe uma alternativa de linguagem ou estilo. Explicar o benefício esperado e o custo sem apresentá-la como defeito. |

Alta prioridade indica impedimento, risco de perda, viagem errada ou barreira de acesso. Média indica esforço evitável, correções ou incerteza sobre o resultado. Baixa indica acabamento com impacto limitado. Para hipótese, usar “impacto potencial”. Preferências ficam em seção separada. Sem evidência suficiente, marcar pendente.

**Exemplo de separação.** Em UX-01, a regra que oculta o indicador até 780 px é comprovada na base. A possibilidade de repetir a edição é hipótese. Uma faixa abaixo do topo é alternativa de design. Um aviso equivalente e perceptível em outro ponto enfraqueceria a hipótese. A existência de um alerta de falha grave não demonstra confirmação de sucesso.

## Inventário por tela

Uma linha representa um estado de uma jornada. Repetir quando permissões, origem dos dados ou contexto alterarem a interação. Usar os nomes da [lista inicial](../../../../docs/ui-ux/diagnostico-inicial.md#inventário-inicial) para facilitar a comparação.

| Tela e tarefa | Estado e papel | Largura, tema e meio | Componente e origem | Evidência e localização | Achados e pendências |
| --- | --- | --- | --- | --- | --- |
| Exemplo · topo após salvar | Envio pendente, membro | Até 780 px, CSS, tema não observado | AppLayout, compartilhado | Base e3fc666, styles.css linha 480 | UX-01. Verificar anúncio e alternativa com menu fechado. |

Investigue se o estado nasce em uma página e é apresentado por um componente comum. Um erro de validação local e um indicador global oculto podem coexistir. Agrupe causas iguais, liste consumidores e preserve impactos diferentes. Classifique a origem como local, compartilhada ou indeterminada, justificando com [RD-SIS-03](sistema-design.md#rd-sis-03).

## Planilha de revisão

As 17 dimensões correspondem ao escopo da primeira auditoria. Esta numeração organiza a análise e não altera o catálogo funcional. Para cada linha relevante, substituir “pendente” por observado, risco, pendente ou não aplicável com motivo, e indicar a evidência ou o ID do achado. “Observado” exige dizer o que foi visto. “Pendente” nunca conta como aprovação.

| Item | Critério | Pergunta para a revisão | Guia | Resultado e evidência |
| --- | --- | --- | --- | --- |
| 01 | Identidade e consistência | É possível reconhecer a mesma viagem e os mesmos papéis visuais entre telas? | [Direção](direcao-arte.md) | Pendente |
| 02 | Hierarquia da informação | Viagem, data, tarefa e alerta aparecem em ordem útil? | [Hierarquia](hierarquia-visual.md) | Pendente |
| 03 | Tipografia e legibilidade | Campos, números e nomes resistem à ampliação? | [Tipografia](tipografia.md) | Pendente |
| 04 | Cores, contraste e temas | O estado é legível nos fundos efetivos de ambos os temas? | [Cores](cores.md) | Pendente |
| 05 | Espaçamento e densidade | Distâncias e alinhamento ajudam a relacionar grupos e ações? | [Espaçamento](espacamento.md) | Pendente |
| 06 | Navegação e arquitetura da informação | Seleção, caminho direto, histórico e volta mantêm o contexto? | [Padrões](padroes-interacao.md) | Pendente |
| 07 | Responsividade | Alguma largura ou rotação encobre dados ou ações? | [Larguras](responsividade.md) | Pendente |
| 08 | Ergonomia e uma mão | A ação é alcançável sem precisão excessiva ou gesto obrigatório? | [Celular](celular.md) | Pendente |
| 09 | Formulários e teclado virtual | Campo, mensagem e ação continuam alcançáveis durante a correção? | [Teclado](celular.md#rd-mob-03) | Pendente |
| 10 | Diálogos, menus e sobreposições | O foco segue o tipo de painel e encontra uma saída? | [Painéis](padroes-interacao.md#rd-int-01) | Pendente |
| 11 | Acessibilidade WCAG 2.2 | Nome, função, estado e percurso têm evidência adequada? | [Acessibilidade](acessibilidade.md) | Pendente |
| 12 | Retorno das ações e prevenção de erros | Há distinção entre toque, espera, confirmação e correção? | [Microinterações](microinteracoes.md) | Pendente |
| 13 | Vazio, carregamento e falha | É possível distinguir zero, indisponível e pendente e recuperar o trabalho? | [Estados](sistema-design.md#matriz-de-estados) | Pendente |
| 14 | Clareza e esforço cognitivo | O viajante precisa memorizar, repetir dados ou procurar uma decisão? | [Carga](carga-cognitiva.md) | Pendente |
| 15 | Consistência entre desktop e celular | O fluxo mantém campos, ações, seleção e contexto nas duas composições? | [Responsividade](responsividade.md) | Pendente |
| 16 | Qualidade estética e refinamento | A crítica aponta diferenças observáveis e separa preferências? | [Refinamento](refinamento-visual.md) | Pendente |
| 17 | Preservação de funcionalidades | Rotas, dados, impressão, permissões e recuperação continuam contemplados? | [Sistema](sistema-design.md) e [critérios](../../../../docs/criteria/) | Pendente |

## Ficha de achado

Para facilitar comparação, utilizar os campos abaixo. Incluir somente evidências disponíveis e omitir dados sensíveis.

| Campo | Preenchimento |
| --- | --- |
| Identificação | UX original quando houver, tela e tarefa, versão e escopo. Para algo inédito, usar descrição provisória. |
| Evidência | Arquivo e linha ou artefato anonimizado, estado, largura, tema, origem compartilhada ou local. |
| Avaliação | Certeza, impacto na tarefa, prioridade e eventual contraexemplo. |
| Fundamento | [Regra RD e origem](rastreabilidade.md), AC existente se pertinente, princípio WCAG e critério ou motivo de inaplicabilidade. |
| Recomendação | Menor mudança útil, comportamento a preservar e alternativa se houver. |
| Validação | Condição inicial, ação, resultado esperado, evidência ainda necessária e meio de observação. |

Concluir com o risco de maior impacto, o que já funciona e a próxima verificação que mais reduziria a incerteza. Não atribuir melhora de tempo, legibilidade percebida ou taxa de erro sem comparação apropriada.
