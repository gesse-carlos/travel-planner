# COR-04 — D06: regras de voo e impressão

**Modelo/raciocínio:** GPT-5.6, médio.

## Objetivo

Alinhar tela e documento impresso ao contrato de que voos não têm dias
alocados, removendo controles e texto contraditório.

## Evidências

R13 confirmou deslocamento preferencial, mas `TripPrintDocument` ainda traz
frase incompatível e `Schedule` exibe botões ± dia desativados para voo.

## Escopo

Remover a frase contraditória e os controles de voo, preservar trecho, legenda,
deslocamento preferencial e a regra de cálculo.

## Exclusões

Não alterar datas de outros transportes, layout amplo, CSS não relacionado ou
iniciar COR-05.

## Dependências

COR-03 e critérios `AC-PDF-02`, `AC-PDF-03`, `AC-CRONO-12`.

## Riscos

Remover uma indicação legítima, quebrar impressão ou duplicar legenda.

## Critérios de aceite

Voo não possui controles de dias nem texto contraditório; trecho, legenda e
deslocamento preferencial aparecem uma vez e o cálculo existente permanece.

## Validações

Testar DOM e prévia de impressão, suíte, build, gate pós-commit e CI atual.

## Recomendação de raciocínio

Médio por escopo delimitado e regressão baixa, mantendo o contrato já medido.
