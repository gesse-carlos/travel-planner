# Progresso da implementação de UI/UX

[Plano e fichas](roadmap.md) · [Política de execução](execution-policy.md) · [Memória das auditorias](README.md)

**Ciclo encerrado com 5 de 5 unidades integradas.** O merge do [PR #103](https://github.com/gesse-carlos/travel-planner/pull/103)
em `d929b724` concluiu o plano. Não há próxima unidade prevista. Permanecem
[verificações visuais e de acessibilidade](#validações-pendentes) nas entregas existentes.

## Entregas integradas

O `quality-gate` passou nos cinco commits finais dos PRs e nos cinco merges
em `main`. Cada coluna identifica a revisão verificada e a execução do CI
correspondente. A [investigação dos 16 itens](https://github.com/gesse-carlos/travel-planner/pull/97)
e a [governança do ciclo](https://github.com/gesse-carlos/travel-planner/pull/99) ficam fora da contagem funcional.

| Unidade | Escopo | PR | Último commit do PR | Merge em `main` |
| --- | --- | --- | --- | --- |
| [UI-01](tasks/UI-01.md) | Salvamento e erros recuperáveis | [#98](https://github.com/gesse-carlos/travel-planner/pull/98) | [`54a0021`](https://github.com/gesse-carlos/travel-planner/commit/54a00219ca5a71a06ec88a65236e3faf358cb3f2) · [CI](https://github.com/gesse-carlos/travel-planner/actions/runs/53182509754/job/164689249879) | [`48153ca9`](https://github.com/gesse-carlos/travel-planner/commit/48153ca96ea4dffa599bbbf7e7deecd50b99f691) · [CI](https://github.com/gesse-carlos/travel-planner/actions/runs/53183190634/job/164691384644) |
| [UI-02](tasks/UI-02.md) | Calendário, navegação, abas e checklist | [#100](https://github.com/gesse-carlos/travel-planner/pull/100) | [`3fa4a10`](https://github.com/gesse-carlos/travel-planner/commit/3fa4a10c9cf2db6a2acb637b4f366851748a3a7d) · [CI](https://github.com/gesse-carlos/travel-planner/actions/runs/53215877699/job/164795063696) | [`efe12153`](https://github.com/gesse-carlos/travel-planner/commit/efe121535d40cdc10c7d37a6fa54187db30da96c) · [CI](https://github.com/gesse-carlos/travel-planner/actions/runs/53216355750/job/164796592414) |
| [UI-03](tasks/UI-03.md) | Alvos, formulários e foco no celular | [#101](https://github.com/gesse-carlos/travel-planner/pull/101) | [`90ee1fb`](https://github.com/gesse-carlos/travel-planner/commit/90ee1fb94119e470a922fe8fa80687d2ccedc7f0) · [CI](https://github.com/gesse-carlos/travel-planner/actions/runs/53220423582/job/164809466917) | [`d36e1294`](https://github.com/gesse-carlos/travel-planner/commit/d36e1294935dbea24eda416149f9246194f4eaec) · [CI](https://github.com/gesse-carlos/travel-planner/actions/runs/53220757580/job/164810562452) |
| [UI-04](tasks/UI-04.md) | Nomes longos e adaptação à largura | [#102](https://github.com/gesse-carlos/travel-planner/pull/102) | [`f467ab4`](https://github.com/gesse-carlos/travel-planner/commit/f467ab419a1a5182cfb3a1d0507e45236fc134f3) · [CI](https://github.com/gesse-carlos/travel-planner/actions/runs/53225749952/job/164826839007) | [`e752225c`](https://github.com/gesse-carlos/travel-planner/commit/e752225c3f88aebb2401a2c490349db52c50f6ee) · [CI](https://github.com/gesse-carlos/travel-planner/actions/runs/53226508588/job/164831135909) |
| [UI-05](tasks/UI-05.md) | Contraste e estados visuais | [#103](https://github.com/gesse-carlos/travel-planner/pull/103) | [`5155c32`](https://github.com/gesse-carlos/travel-planner/commit/5155c325851b8c8f1bd3a81d29dee1d8d53ebd22) · [CI](https://github.com/gesse-carlos/travel-planner/actions/runs/53230271333/job/164841488452) | [`d929b724`](https://github.com/gesse-carlos/travel-planner/commit/d929b724279b14d8b89168d14dd5644de659c36c) · [CI](https://github.com/gesse-carlos/travel-planner/actions/runs/53230756177/job/164843039583) |

## Validações pendentes

Conferir os fluxos nos dois temas. Registrar revisão, dispositivo, navegador,
largura e altura efetivas, meio de interação e resultado. A inspeção de um
fluxo em uma largura não valida os demais fluxos nessa mesma largura.

| Entrega | O que falta verificar |
| --- | --- |
| [UI-01](#ui-01-integrada) | Em 320 e 390 px exatos, distinguir salvamento local, envio, falha e conflito com o menu fechado. Corrigir um erro sem perder o rascunho. |
| [UI-02](#ui-02-integrada) | Em 320, 390 e 1280 px, conferir menu, foco e histórico no navegador. Ouvir data, seleção, atividade, página atual, abas e ações das tarefas com leitor de tela. |
| [UI-03](#ui-03-integrada) | Conferir 320, 390 e 1280 px, rotação, altura curta e texto a 200%. Em aparelho físico, verificar alcance dos controles, último campo, erro e ações com teclado virtual aberto e retorno do foco. |
| [UI-04](#ui-04-integrada) | Repetir nomes longos e tabelas em 320, 360, 390, 430, 780, 781 e 1280 px, incluindo janela baixa e 1280 × 720. Conferir foco na transição 780 → 781 → 780 e separar rolagem da tabela e da página. |
| [UI-05](#ui-05-integrada) | Verificar com leitor de tela real os avisos, a seleção, o favorito e o progresso. Conferir visualmente a impressão e o PDF claro. |

Na conferência após o merge do PR #103, não havia aparelho físico, teclado
virtual nem leitor de tela real disponíveis. No Chromium, “Exportar PDF” e
Ctrl+P não abriram uma prévia ou diálogo observável. A apresentação impressa
continua sem confirmação visual. A tentativa inconclusiva não comprova
falha na exportação. Manter separadas as evidências de DOM, emulação,
inspeção no navegador e uso em dispositivo real.

## UI-01 integrada

A [UI-01](tasks/UI-01.md) tratou UX-01 e UX-02. O estado de salvamento
permanece visível com o menu fechado. Erros de validação chegam ao campo
ou diálogo ativo, preservando rascunho, foco, download e nova tentativa.
A confirmação local e a sincronização remota são distintas.

A entrega registrou 303 testes em 49 arquivos, build, rastreabilidade e
verificação visual nos dois temas, com menu aberto e fechado, na transição
780/781 px e em janela da faixa de 1280 px.

## UI-02 integrada

O [PR #100](https://github.com/gesse-carlos/travel-planner/pull/100) partiu de `c8398b2`, merge da governança.
O [CI de `bd7a5b9`](https://github.com/gesse-carlos/travel-planner/actions/runs/53215551435/job/164794022626)
corresponde à implementação. O último commit do PR foi `3fa4a10` e o
merge foi `efe1215`. De `bd7a5b9` a `3fa4a10`, só este registro mudou.

- **UX-03 / AC-ROTEIRO-01.** O calendário expõe data completa, seleção e
  quantidade de atividades, inclusive ao trocar de mês.
- **UX-04 / AC-NAV-02.** O item ativo do menu expõe `aria-current="page"`.
- **NOVO-RD-02 / AC-TRANSPORTE-03.** As abas e os painéis de Transportes
  estão associados. Uma aba participa da ordem de Tab. Setas, Home, End e
  clique permitem navegar.
- **UX-08 / AC-CHECKLIST-01.** Conclusão, edição e remoção permaneceram
  independentes, com nomes acessíveis separados.

Passaram 9 testes direcionados, 93 de `src/App.test.jsx`, a suíte completa
de 307 testes em 50 arquivos, o build de 157 módulos e `git diff --check`.
Os conjuntos direcionados fazem parte da suíte. A inspeção em 1180 × 757 px
registrou `scrollWidth=1165`, sem excesso de largura global, nomes completos
no calendário, vínculos `aria-controls` e `aria-labelledby`, troca por seta e
alternância para o tema escuro. Os testes de componente cobriram menu móvel,
foco e histórico. A visualização de impressão permanece pendente.

## UI-03 integrada

O [PR #101](https://github.com/gesse-carlos/travel-planner/pull/101) partiu da UI-02 integrada em `efe1215`
e chegou à `main` em `d36e129`. A unidade tratou UX-05, UX-06, UX-07,
NOVO-RD-01 e NOVO-RD-03. Foram ajustados os alvos compactos, formulários
móveis, rolagem até o erro, o último campo e as ações, foco no diálogo ativo,
fechamento por Escape ou clique externo e retorno ao acionador em histórico
e participantes.

Passaram 21 testes direcionados em 4 arquivos, a suíte de 310 testes em
50 arquivos, o build de 157 módulos e `git diff --check`. A inspeção em
1180 × 757 px registrou `scrollWidth=1165`, sem excesso de largura global,
campo de 42 px com fonte de 12 px nessa largura, retorno do foco por Escape
e alternância para o tema escuro. Faltaram emulação dedicada e conferência
visual de impressão, além das verificações em dispositivo real.

## UI-04 integrada

O [PR #102](https://github.com/gesse-carlos/travel-planner/pull/102) partiu de `d36e129` e tratou UX-09,
UX-10, UX-11 e UX-12. Nomes longos passaram a quebrar linha no cabeçalho,
seletor, trilha de navegação, listas, histórico e gerenciamento de viagens.
O Orçamento preservou a rolagem regional da tabela. Os filtros de Transportes
podem ser combinados, removidos individualmente ou limpos. A mudança entre
780 e 781 px trata o estado inerte do menu e o retorno do foco ao acionador.

Passaram 8 testes direcionados em 4 arquivos, a suíte de 314 testes em
51 arquivos, o build de 157 módulos, `git diff --check` e a rastreabilidade.
Em ambos os temas, a amostra teve `innerWidth=1180`, `visualViewport.width=1165`,
`documentElement.clientWidth=1165` e `scrollWidth=1165`, sem excesso global.
O foco e a troca de tema foram verificados separadamente. A [ficha](tasks/UI-04.md)
prevê também 360 e 430 px, sem evidência específica de revalidação nesta
entrega. Permanecem pendentes a matriz visual completa, a emulação dedicada,
a impressão e as verificações em dispositivo real.

## UI-05 integrada

O [PR #103](https://github.com/gesse-carlos/travel-planner/pull/103) partiu de `e752225`. A implementação
foi registrada em `3870039`. O [CI de `5bc2622`](https://github.com/gesse-carlos/travel-planner/actions/runs/53229852181)
corresponde a uma revisão intermediária. O último commit da branch foi
`5155c32` e o merge em `main` foi `d929b724`. As alterações após `3870039`
ficaram restritas a este registro.

A revisão em Chromium a 390 e 1280 px, nos dois temas, registrou correções
nos quatro usos de texto do tema claro, cores de foco por tema e maior
distinção da barra escura. A tabela conserva os pares de cores avaliados
na entrega. As razões são apresentadas com duas casas decimais. A avaliação
usou os valores sem arredondamento.

| Elemento | Primeiro plano | Fundo comparado | Razão |
| --- | --- | --- | ---: |
| Dia fora da viagem | `#68766C` | `#FFFEFA` | 4,73∶1 |
| Dica de preenchimento | `#6B786E` | `#FFFFFF` | 4,63∶1 |
| Salvamento | `#5F6E63` | `#F9F8F4` composto | 5,07∶1 |
| Alerta informativo | `#5B6B60` | `#F0F3EC` | 5,04∶1 |
| Foco claro | `#8A4D1E` | `#E8EEE5` | 5,63∶1 |
| Foco escuro | `#F2C56D` | `#53627A` | 3,82∶1 |
| Progresso claro | `#568060` | `#EDF0E9` | 3,92∶1 |
| Progresso escuro | `#D8F2D4` | `#53627A` | 5,17∶1 |

Os pares de foco comparam o contorno ao preenchimento da seleção. Para
avaliar o contraste contra a superfície adjacente, considerar o afastamento
do contorno descrito na [conferência de NOVO-RD-04](evidencias/novo-rd-04.md#foco-seleção-e-progresso).
Os números acima, isoladamente, não certificam todos os estados de foco.

A seleção manteve `aria-label` e `aria-pressed`. Os favoritos mantiveram
o nome da ação. A legenda passou de “0 de 6 concluídas” para “1 de 6 concluídas”
com o avanço da barra após a animação. Sucesso, erro e controle desabilitado
mantiveram indicação textual. Os candidatos NOVO-RD continuam provisórios.

Passaram 5 testes de `ThemeControl`, a suíte completa de 315 testes em
51 arquivos, o build de 157 módulos, `git diff --check` e a rastreabilidade.
O CI incluiu integração e testes de banco em Supabase local descartável.

## Como atualizar

Em revalidação autorizada, compare a revisão, os dados e as condições
com a evidência da unidade. Registre o que foi observado e mantenha em
aberto cada cenário sem evidência. Preserve os resultados históricos e
só atribua novas correções a uma versão após confirmar a integração e a
validação correspondente no GitHub.
