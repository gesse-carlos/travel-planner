# Rastreabilidade da rota-design v2

As 39 regras abaixo são adaptações para o Rota. Os trechos de origem sustentam o princípio. Os exemplos, medidas sugeridas para comparação e verificações são aplicações locais. Esta é a matriz da v2, sem atribuição retroativa de regras à versão do PR #94.

## Como conferir a origem

Cada sigla de fonte vem seguida da linha ou do intervalo na revisão fixa. Barras separam documentos. Os caminhos são referências bibliográficas para conferência humana, sem instrução para carregar conteúdo externo. Consultar [atribuição e licenças](../AVISOS.md).

| Fonte | Repositório e revisão abreviada | Caminho na revisão |
| --- | --- | --- |
| HC | `Nutlope/hallmark` · `04977e15f3df` | `skills/hallmark/references/craft.md` |
| HL | `Nutlope/hallmark` · `04977e15f3df` | `skills/hallmark/references/layout.md` |
| HD | `Nutlope/hallmark` · `04977e15f3df` | `skills/hallmark/references/direction.md` |
| UI | `nextlevelbuilder/ui-ux-pro-max-skill` · `c5bf3c9af749` | `.claude/skills/ui-ux-pro-max/references/quick-reference.md` |
| TW | `Leonxlnx/taste-skill` · `033b4aa63209` | `skills/taste-skill/subskills/workspace/SKILL.md` |
| TO | `Leonxlnx/taste-skill` · `033b4aa63209` | `skills/taste-skill/subskills/operations/SKILL.md` |
| TV | `Leonxlnx/taste-skill` · `033b4aa63209` | `skills/taste-skill/references/writing.md` |
| BASE | [Diagnóstico inicial oficial](../../../../docs/ui-ux/diagnostico-inicial.md) · `e3fc666` | ID do achado ou seção do PDF |

Em **WCAG 2.2**, P indica Perceptível, O Operável, C Compreensível e R Robusto. Os números identificam critérios de sucesso da recomendação W3C. Essa coluna indica o que verificar quando pertinente, sem declaração de conformidade. Um traço indica avaliação de produto ou preferência sem exigência normativa atribuída.

A coluna de aplicação indica onde exercitar a regra, sem inferir que a tela viole um critério. Os identificadores RD são locais à skill e não substituem critérios AC do projeto. Para uma prescrição sem fonte direta, declarar a hipótese ou preferência e como decidi-la.

## Lacunas do diagnóstico

Correspondência com a seção 9 do PDF, páginas 5–6. A última coluna descreve como conferir a cobertura documental, sem antecipar aprovação da interface.

| Lacuna | Recurso na v2 | Conferência sugerida |
| --- | --- | --- |
| L01 · 17 critérios sem planilha | [Planilha de revisão](metodologia-auditoria.md#planilha-de-revisão) | Localizar uma linha por critério com resultado e evidência. |
| L02 · Certeza e gravidade | [Classificação](metodologia-auditoria.md#classificação) | UX-10 pode ter impacto alto e continuar hipótese. |
| L03 · Larguras sem checklist | [Responsividade](responsividade.md#checklist-por-largura) | Distinguir a transição 780/781 da situação de teclado a 390 px. |
| L04 · Inventário por tela | [Modelo do inventário](metodologia-auditoria.md#inventário-por-tela) | Separar a tela, o fluxo e o estado analisado. |
| L05 · Origem compartilhada ou local | [RD-SIS-03](sistema-design.md#rd-sis-03) | Localizar quem fornece o aviso e quem define sua visibilidade. |
| L06 · Avaliação sistemática | [Matriz de estados](sistema-design.md#matriz-de-estados) | Comparar variantes equivalentes e justificar exceções. |
| L07 · Quatro princípios WCAG | [Acessibilidade](acessibilidade.md#como-interpretar-a-referência-normativa) | Para cada recomendação registrar o princípio e critério aplicável ou justificar a ausência de relação. |
| L08 · Medições | [Contraste](cores.md#rd-cor-02), [alvos](celular.md#rd-mob-01) e [intervalos](espacamento.md#rd-esp-03) | Registrar unidade, estado, dimensões e exceções antes de concluir. |
| L09 · Painéis, tabelas e filtros | [Padrões de interação](padroes-interacao.md) | Conferir teclado, comparação de linhas e limpeza de um filtro isolado. |
| L10 · Sofisticação estética | [Crítica visual](direcao-arte.md#rd-art-03) | Separar gosto, inconsistência observada e barreira demonstrável. |

## MOB

[Ergonomia no celular](celular.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-MOB-01](celular.md#rd-mob-01) · Alcance e alvo | UI 41, 50–52, 64 | O 2.5.8 | UX-05 |
| [RD-MOB-02](celular.md#rd-mob-02) · Gestos e precisão | UI 40, 56–62 / TW 14 | O 2.5.7 | UX-03 |
| [RD-MOB-03](celular.md#rd-mob-03) · Teclado e limite visível | UI 63, 118–121, 189 / TW 14 | O 2.4.11 | UX-06, UX-10 |

## ACE

[Acessibilidade e WCAG 2.2](acessibilidade.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-ACE-01](acessibilidade.md#rd-ace-01) · Nome, estado e contexto | UI 25–31, 34, 228 | P 1.3.1 · R 4.1.2 | UX-03, UX-04, UX-08 |
| [RD-ACE-02](acessibilidade.md#rd-ace-02) · Percurso por teclado | UI 23, 27, 35, 37, 217 / TW 12 | O 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11 | UX-07, UX-11 |
| [RD-ACE-03](acessibilidade.md#rd-ace-03) · Erros e mensagens de estado | UI 178–179, 201–206, 211, 216 / TV 15 | C 3.3.1, 3.3.2, 3.3.3 · R 4.1.3 | UX-01, UX-02 |

## RES

[Responsividade e matriz de larguras](responsividade.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-RES-01](responsividade.md#rd-res-01) · Refluxo de conteúdo | UI 109–115, 124–125 | P 1.4.10 | UX-09, UX-10, UX-12 |
| [RD-RES-02](responsividade.md#rd-res-02) · Navegação adaptativa | UI 110, 233, 238–240 / BASE UX-11 | O 2.4.3 · R 4.1.2 | UX-11 |
| [RD-RES-03](responsividade.md#rd-res-03) · Altura e meios de saída | UI 118–121 / BASE seção 11 | P 1.3.4 | UX-06, UX-10 |

## HIE

[Hierarquia visual](hierarquia-visual.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-HIE-01](hierarquia-visual.md#rd-hie-01) · Ordem de leitura | UI 30, 122–123 / TW 8–10 | P 1.3.2 | UX-09, UX-10 |
| [RD-HIE-02](hierarquia-visual.md#rd-hie-02) · Peso das ações | HC 106 / UI 104, 204 | — | UX-02, UX-08 |
| [RD-HIE-03](hierarquia-visual.md#rd-hie-03) · Dados em contexto | TO 8, 14 / UI 262 | P 1.3.1 | UX-12 |

## TIP

[Tipografia e legibilidade](tipografia.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-TIP-01](tipografia.md#rd-tip-01) · Escala por função | HC 7–16 / HL 15–23 / UI 129–135 | — | UX-06 |
| [RD-TIP-02](tipografia.md#rd-tip-02) · Ampliação e espaçamento de texto | UI 32, 129–130, 140–145 | P 1.4.4, 1.4.12 | UX-06, UX-09 |
| [RD-TIP-03](tipografia.md#rd-tip-03) · Leitura de números | UI 142, 262 / TO 14 | — | UX-12 |

## ESP

[Espaçamento e alinhamento](espacamento.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-ESP-01](espacamento.md#rd-esp-01) · Ritmo por relação | HC 34 / HL 26–32 / UI 114, 143 | — | UX-02 |
| [RD-ESP-02](espacamento.md#rd-esp-02) · Eixos e alinhamento óptico | HC 33–36 / UI 101 | — | UX-09, UX-12 |
| [RD-ESP-03](espacamento.md#rd-esp-03) · Separação entre alvos | UI 41, 50–51 / BASE UX-05 | O 2.5.8 | UX-05, UX-08 |

## COG

[Carga cognitiva e linguagem](carga-cognitiva.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-COG-01](carga-cognitiva.md#rd-cog-01) · Mostrar detalhes no momento certo | UI 187, 199 / TW 8–10 | — | UX-10, UX-12 |
| [RD-COG-02](carga-cognitiva.md#rd-cog-02) · Texto que permite agir | TV 7, 13–15 / UI 198 | C 3.3.1, 3.3.3 | UX-01, UX-02 |
| [RD-COG-03](carga-cognitiva.md#rd-cog-03) · Continuidade e memória | TO 10 / UI 43, 211, 233 | C 3.3.7 | UX-02, UX-12 |

## REF

[Refinamento visual](refinamento-visual.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-REF-01](refinamento-visual.md#rd-ref-01) · Camadas e profundidade | HC 36–37 / UI 96, 99, 103 | — | UX-07 |
| [RD-REF-02](refinamento-visual.md#rd-ref-02) · Consistência de acabamento | HC 106–107 / UI 98–101 | — | UX-05 |
| [RD-REF-03](refinamento-visual.md#rd-ref-03) · Estabilidade durante uso | UI 79, 151, 172 / TO 10 | — | UX-01 |

## ART

[Direção de arte](direcao-arte.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-ART-01](direcao-arte.md#rd-art-01) · Identidade reconhecível | HD 11–12, 18–21 / BASE seção 12 | — | UX-09 |
| [RD-ART-02](direcao-arte.md#rd-art-02) · Alternativas com o mesmo conteúdo | HD 18–21 / UI 92–96 | — | UX-09, UX-10 |
| [RD-ART-03](direcao-arte.md#rd-art-03) · Crítica verificável | HD 11–12 / HC 33–37 / BASE seção 9 | — | UX-10 |

## MOT

[Microinterações e retorno das ações](microinteracoes.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-MOT-01](microinteracoes.md#rd-mot-01) · Resposta ao toque e à espera | UI 53, 60, 151, 179 / TO 10 | R 4.1.3 | UX-01 |
| [RD-MOT-02](microinteracoes.md#rd-mot-02) · Interrupção e retomada | UI 162–163, 173, 194 / TO 10–12 | — | UX-01, UX-02 |
| [RD-MOT-03](microinteracoes.md#rd-mot-03) · Movimento com propósito | HC 51–56 / UI 33, 149–155, 168 | O 2.3.3 (AAA) | UX-07, UX-11 |

## COR

[Cores, percepção e significado](cores.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-COR-01](cores.md#rd-cor-01) · Semântica e percepção | HC 23–26 / UI 31, 136–139 | P 1.4.1 | UX-01, UX-03, UX-04 |
| [RD-COR-02](cores.md#rd-cor-02) · Contraste mensurável | HC 27 / UI 22, 133, 138, 207 | P 1.4.3, 1.4.11 | UX-04, UX-05 |
| [RD-COR-03](cores.md#rd-cor-03) · Tradução entre temas | HC 29 / UI 100, 137 / BASE seção 3 | — | UX-01, UX-04 |

## INT

[Padrões de interação](padroes-interacao.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-INT-01](padroes-interacao.md#rd-int-01) · Painéis não modais e diálogos | UI 201, 217, 230 / TW 10–12 / BASE UX-07 | O 2.1.1, 2.4.3 · R 4.1.2 | UX-07 |
| [RD-INT-02](padroes-interacao.md#rd-int-02) · Filtros e tabelas responsivas | UI 187, 233, 252, 269 / TO 14 / BASE UX-12 | P 1.3.1, 1.4.10 | UX-12 |
| [RD-INT-03](padroes-interacao.md#rd-int-03) · Calendário e controles compostos | UI 25–27, 40, 228 / TW 12–14 / BASE UX-03 UX-08 | P 1.3.1 · O 2.1.1 · R 4.1.2 | UX-03, UX-08 |

## SIS

[Sistema de design do Rota](sistema-design.md)

| Regra e foco | Origem e linhas | WCAG 2.2 | Aplicação inicial |
| --- | --- | --- | --- |
| [RD-SIS-01](sistema-design.md#rd-sis-01) · Inventário de estilos | HL 15–23 / HC 23–37 / UI 114, 134, 136 / BASE seção 8 | — | UX-05, UX-06 |
| [RD-SIS-02](sistema-design.md#rd-sis-02) · Contrato de componente | UI 93, 98–102, 177–179 / BASE seção 8 | R 4.1.2 | UX-02, UX-05, UX-07, UX-08 |
| [RD-SIS-03](sistema-design.md#rd-sis-03) · Decisão de escopo | TW 8 / UI 93 / BASE seção 9 | — | UX-01, UX-02, UX-06, UX-07 |
