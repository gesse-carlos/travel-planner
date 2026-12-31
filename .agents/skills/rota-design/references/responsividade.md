# Responsividade e matriz de larguras

Considere o conteúdo que precisa caber em cada largura. Registre pixels CSS da área útil, altura, orientação, zoom, tema e navegador quando conhecidos.

## RD-RES-01

**Refluxo de conteúdo.** Confirme se a página pode ser lida sem rolagem em duas dimensões a 320 px CSS. Uma tabela que exige visão bidimensional pode ter rolagem regional. Essa exceção não se estende ao restante da tela.

**Como verificar.** Comparar a largura do conteúdo e a do contêiner. Identificar qual elemento transborda e se texto, contexto ou ação ficam inacessíveis. Ocultar o excesso pode apenas esconder o problema.

## RD-RES-02

**Navegação adaptativa.** O limite inicial do Rota é 780 px. Confira o CSS e a condição do componente na revisão avaliada antes de comparar menu sobreposto e barra fixa.

**Como verificar.** Com o menu aberto, passar de 780 a 781 px e voltar. Observar foco, fundo, estado expandido e controles inertes. Também prever entrada direta pela URL e retorno pelo histórico.

## RD-RES-03

**Altura e meios de saída.** Verifique se uma altura curta ou rotação ainda permite navegar, fechar o diálogo e recuperar o último item. Impressão usa composição própria e apresentação clara.

**Como verificar.** Em 560 px de altura, localizar perfil e viagem e alcançar o fim da navegação. Na impressão, verificar páginas, notas extensas e ausência dos controles de edição separadamente.

## Checklist por largura

Em cada linha e nos **dois temas**, registrar extravasamento da página e da região, cortes, colisões, tamanho do menor alvo e distância ao vizinho, foco oculto e acesso à ação final. Preencher com uma medida, evidência descritiva, pendente ou não aplicável com justificativa. Registrar o retângulo clicável em px CSS, não o número de pixels da captura. Separar simulação, navegador e aparelho físico.

| Contexto | Tarefa discriminante | Observar em especial |
| --- | --- | --- |
| 320 px | Abrir uma viagem com nome extenso e exportação disponível | Topo sem colisão, calendário utilizável, aviso e último botão alcançáveis. |
| 360 px | Abrir e fechar menu e histórico, navegar pelo teclado | Foco no destino correto, ações distinguíveis e título recuperável. |
| 390 px | Corrigir a última data de uma reserva | Repetir em aparelho real com teclado aberto, rotação e uma mão. Observar área útil e ação de salvar. |
| 430 px | Comparar despesas e aplicar filtros de transporte | Valores sem cortes, campos identificáveis, seleção e ação de limpar visíveis. |
| 780 px | Abrir a navegação sobreposta | Confirmar fundo, foco, fechamento e isolamento dos controles do menu fechado. |
| 781 px | Alargar e estreitar com menu aberto | Conferir barra lateral, controles acessíveis, foco e ausência de fundo residual nos dois sentidos. |
| 1280 × 720 px | Percorrer perfil, viagens e última seção | Conferir navegação e retorno pelo histórico, sem sobreposição de controles. |
| Desktop com 560 px de altura | Rolar a barra lateral e um formulário comprido | Manter acesso a perfil, seleção e ação final. Registrar também a largura usada. |
| Impressão | Visualizar prévia e páginas com notas extensas | Documento claro, legendas, quebras e conteúdo relevante, sem comandos de edição. |

Cruzar os casos relevantes com texto a 200%, orientação horizontal e alturas baixas. Conferir AC-NAV-02, AC-NAV-04, AC-LAYOUT-01, AC-TEMA-01 e AC-PDF-03. Uma largura recomendada para teste não cria um breakpoint no CSS.

[Fontes e relação com os achados](rastreabilidade.md#res) · [Método de revisão](metodologia-auditoria.md)
