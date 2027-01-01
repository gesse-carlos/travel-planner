# P3 · NOVO-RD-04 · Contraste e paleta

[Índice das auditorias](../README.md) · Candidato provisório · Investigado com falhas e cobertura parcial.

Ao escolher uma data no tema claro, o viajante encontra dias fora da viagem
que continuam disponíveis, mas têm contraste de apenas 1,74∶1. O contorno de
foco também tem pouco contraste nessa superfície. Esses são os primeiros
estados a rever junto com a legibilidade dos textos de formulário e retorno.
O ensaio não avaliou a frequência de erros de uso.

## Base e alcance

A coleta usou a [versão do aplicativo do PR #95](https://github.com/gesse-carlos/travel-planner/commit/7f9f6ed65bd2709b633316dbc8bbc1c922da7d69).
A [comparação até o merge do PR #96](https://github.com/gesse-carlos/travel-planner/compare/7f9f6ed65bd2709b633316dbc8bbc1c922da7d69...09b170e17aa78911f59561bc5844ceb9f0e3ad2c)
mostra apenas mudanças de documentação e orientação dos agentes. A coleta
não inclui as edições do [experimento local](p3-local.md).

O ensaio usou Chromium com Playwright, dados fictícios e dois temas.
As 50 capturas estáticas precederam o redimensionamento, com escala 1.
Em cada registro, a largura pedida coincidiu com a janela, a área visual,
a área útil do documento e a largura total do conteúdo.

| Cenário | Larguras em pixels CSS | Capturas |
| --- | --- | ---: |
| Visão geral | 320, 360, 390, 430, 780, 781 e 1280 | 14 |
| Ações e favoritos, favorito marcado, calendário, foco no calendário, progresso antes e após concluir uma tarefa, formulário, validação e alerta | 390 e 1280 | 36 |

## Texto no tema claro

Os quatro usos abaixo ficaram aquém de 4,5∶1 para texto de 12 px pelo
[critério 1.4.3 da WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum).
A [conferência de contraste](../../../.agents/skills/rota-design/references/cores.md#rd-cor-02)
usou luminância relativa sRGB e o fundo efetivo, sem arredondar para
classificar. A tabela abrevia as razões para leitura.

| Estado observado | Cor do texto | Fundo efetivo | Peso | Razão |
| --- | --- | --- | --- | ---: |
| Dia fora da viagem, `.calendar-day.outside-trip` | `#C0C5BC` | `#FFFEFA` do painel sob o botão transparente | 400 | 1,74∶1 |
| Dica “Hospedagem ou outro local”, `.field input::placeholder` | `#A1AAA2` | `#FFFFFF` | 600 no campo | 2,39∶1 |
| “Salvo neste dispositivo”, `.save-status` | `#79877D` | `rgb(249.44, 248.44, 243.66)` após compor o topo com opacidade de fundo 0,74 | 400 | 3,56∶1 |
| Alerta informativo, `.alert.info-alert` | `#69786D` | `#F0F3EC` | 400 | 4,16∶1 |

- O [calendário](https://github.com/gesse-carlos/travel-planner/blob/7f9f6ed65bd2709b633316dbc8bbc1c922da7d69/src/pages/Itinerary.jsx#L64) desabilita somente células sem data. O texto do dia selecionado superou 4,5∶1 nos dois temas.
- A coleta de estilos consultou Nome e Cidade. Esses campos não têm dica configurada no [formulário de atividade](https://github.com/gesse-carlos/travel-planner/blob/7f9f6ed65bd2709b633316dbc8bbc1c922da7d69/src/App.jsx#L497-L504). A conferência verificou os pixels da dica visível no campo de origem em 390 e 1280 px.
- O indicador de salvamento foi medido quando visível, em 781 e 1280 px. A disponibilidade da confirmação com o menu fechado no celular continua descrita em [UX-01](p0.md#ux-01).

## Foco, seleção e progresso

O [contorno de foco](https://github.com/gesse-carlos/travel-planner/blob/7f9f6ed65bd2709b633316dbc8bbc1c922da7d69/src/assets/styles.css#L40)
tem 3 px de espessura e fica a 2 px do controle. Nas oito capturas de foco
do calendário e do campo Nome, em 390 e 1280 px, a superfície do painel
aparece dos dois lados do traço. A referência para partes visuais necessárias
é 3∶1 contra a cor adjacente pelo [critério 1.4.11](https://www.w3.org/TR/WCAG22/#non-text-contrast).

| Elemento | Cor | Tema claro · fundo e razão | Tema escuro · fundo e razão |
| --- | --- | --- | --- |
| Contorno do dia 1 e do campo Nome | `#D59D55` | `#FFFEFA` · 2,37∶1 | `#162A2E` · 6,25∶1 |
| Barra de progresso sobre a trilha | `#568060` | `#EDF0E9` · 3,92∶1 | `#53627A` · 1,37∶1 |

**Retificação do foco.** Embora o cenário indique foco na seleção, o
`document.activeElement` era o dia 1 nas quatro capturas do calendário.
O dia 26 estava selecionado e sem contorno. A razão de 2,59∶1 do relatório
complementar compara o traço ao preenchimento do dia selecionado no tema
escuro. Essa comparação não demonstra falha do contorno. Repetir com seleção
e foco no mesmo dia, verificando a superfície adjacente.

Para conferir nos dois PNGs `calendar-focus-390-*`, partir do canto superior
esquerdo em (0, 0). Na coluna 53, o traço ocupa as linhas 333 a 335.
As linhas 332 e 336 mostram o fundo adjacente em cada tema.

O [critério 2.4.11, AA](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum)
trata da ocultação total do componente focado. O
[2.4.13, AAA](https://www.w3.org/TR/WCAG22/#focus-appearance) considera a área
do indicador e a mudança de contraste nos mesmos pixels entre estados.
A medição acima não avalia esses dois critérios.

**Progresso.** A barra escura tem baixa distinção. A
[legenda da lista](https://github.com/gesse-carlos/travel-planner/blob/7f9f6ed65bd2709b633316dbc8bbc1c922da7d69/src/components/Checklist.jsx#L15)
informa quantas tarefas foram concluídas e o total. Antes de classificar
o caso em 1.4.11, conferir se a barra comunica algo indispensável além do
texto e repetir a medição com progresso visível após a animação.

**Favoritos.** No tema claro, o traço do ícone mediu 3,32∶1 sem marcação
e 4,32∶1 com marcação sobre `#FFFEFA`. A medição cobre o traço. A identificação
do estado sem depender da cor precisa de verificação própria.

## O que preservar e revalidar

Os [critérios da interface](../../criteria/interface.md) permanecem vigentes.

- **AC-TEMA-01.** A escolha de ambos os temas persistiu após recarregar em 390 px. A validação nativa detectou Nome e Cidade vazios. Ainda faltam estados de sucesso, erro e controle desabilitado na interface, telas de acesso, preferência do sistema, falha ao salvar a escolha, impressão e PDF claro.
- **AC-TEMA-02.** Preservar as funções da paleta escura. Repetir os pares medidos nos dois temas após correções. O uso de cores literais, isoladamente, não demonstra falha.
- **AC-LAYOUT-01.** Repetir com os nomes longos da [P2](p2.md#ux-12) e na transição 780 → 781 → 780 px. A ausência de excesso de largura nesta amostra não resolve as divergências anteriores. Permanecem pendentes aparelho físico, teclado virtual e leitor de tela.

## Fonte e conferência

`evidencias-novo-rd-04.zip` · SHA-256 `697875bc78739288d64fe45d1fc9ae1ecc93344103aed053abaced0c6d41084a`.

Os tamanhos e hashes dos 63 arquivos listados em `manifest.json` conferem.
As 50 imagens correspondem a `capturas-manifest.json` e `medicoes.csv`.
As 1.106 razões de `results.json` foram recalculadas a partir das cores
registradas. Incluem repetições e elementos ocultos. A conferência dos
estados também usou `supplemental.json`, `persistencia-tema.json` e
`form-validation.json`. O registro documental não repetiu a execução em navegador.
