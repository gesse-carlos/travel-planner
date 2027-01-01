# Sistema de design do Rota

Avalie se o mesmo papel visual e comportamental é resolvido de modo previsível. A saída é um inventário com recomendações. Adoção de tokens ou mudanças de componentes dependem de decisão posterior.

## RD-SIS-01

**Inventário de estilos.** Mapeie função, valor atual, variável quando existir, tema, contexto e exceção. Inclua cor, escala tipográfica, espaçamento, raio, sombra, altura de controle e limite responsivo. Parta de `--ink`, `--muted`, `--paper`, `--wash` e `--green`.

**Como verificar.** Compare duas instâncias com papéis iguais. Agrupe valores próximos somente se a intenção for compartilhada. Identifique separadamente exceções de impressão ou densidade.

## RD-SIS-02

**Contrato de componente.** Para botão e botão de ícone, observar ação, alvo e nome. Para campo, rótulo, instrução e erro. Para alerta, severidade e anúncio. Para diálogo e painel, foco e saída. Para vazio, carregamento e recuperação, indicar caminho seguro.

**Como verificar.** Cruze as instâncias com a matriz de estados abaixo. Registre casos ausentes e variantes intencionais. Não presumir que todos os componentes propostos já existem.

## RD-SIS-03

**Decisão de escopo.** Localize o proprietário do comportamento. Se o mesmo seletor ou componente explicar vários sintomas, registrar uma causa comum com exemplos de consumidores. Se cada tela fornecer o dado incorreto separadamente, tratar como causas distintas.

**Como verificar.** Compare duas telas e um contraexemplo. Antes de recomendar padronização, indique quais variantes preservar, quais testes repetiriam o cenário e que ganho justificaria a mudança.

## Matriz de estados

Para cada componente, registrar a tela, instância e evidência em cada estado aplicável. Marcar “não se aplica” com justificativa, “sem evidência”, “consistente” ou “divergente”. Compare no celular, desktop e temas claro e escuro. Incluir impressão quando pertinente.

| Família | Estados ou variantes para comparar | Evidência de consistência |
| --- | --- | --- |
| Botão e ícone | Padrão, ponteiro, foco, pressionado, desabilitado, em envio | Nome, alvo, intenção, proteção contra repetição. |
| Campo e seleção | Vazio, preenchido, foco, inválido, somente leitura | Rótulo, teclado, unidade, instrução e correção. |
| Alerta e estado | Pendente, sucesso local, enviado, falha, conflito | Prioridade, persistência, anúncio e próxima ação. |
| Diálogo e painel | Aberto, aninhado, gravação, saída | Contexto, interação permitida, destino do foco. |
| Lista e tabela | Carregando, sem itens, filtrada, indisponível, recuperada | Dados preservados, distinção entre zero e falha, ação de recuperação. |

Exemplo de conclusão limitada · o acesso adota 16 px no CSS e o diálogo usa 12 px na base de UX-06. Há uma diferença documentada. Confirmar o efeito de leitura no aparelho antes de transformar uma escala de referência em padrão do produto.

[Fontes e relação com os achados](rastreabilidade.md#sis) · [Método de revisão](metodologia-auditoria.md)
