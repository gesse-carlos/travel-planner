# COR-02 — D01: concorrência local entre abas

**Modelo/raciocínio:** GPT-5.6, extra-alto.

## Objetivo

Evitar que gravações locais concorrentes substituam alterações de outra aba
sem conflito, preservando uma cópia recuperável.

## Evidências

Duas abas que começaram com os mesmos lugares produziram `[0,1,0]` depois de
alterações distintas, sem alerta. A escrita comum não compara a última cópia
confirmada; o reparo já possui comparação parcial.

## Escopo

Serializar ou comparar leitura e escrita por origem quando disponível, detectar
divergência, preservar rascunho/exportação e exibir escolha explícita. Cobrir
recarregamento, reparo, reinício e cota.

## Exclusões

Não introduzir servidor, lock remoto, migration, mudança de schema ou nova
estratégia global de estado.

## Dependências

COR-01 recomendado para reutilizar a validação de conteúdo; contrato de
`localTripStorage`, pendência e recuperação.

## Riscos

Perder alterações, criar falsos conflitos, bloquear edição offline ou apagar
pendência de outra viagem.

## Critérios de aceite

- Alterações sequenciais e simultâneas são conservadas ou geram conflito.
- Rascunho alheio nunca é sobrescrito silenciosamente.
- Cota, recarga, reparo e reinício mantêm cópia exportável.

## Validações

Reproduzir em duas abas, testar ordem das escritas e falhas, executar suíte,
build, gate pós-commit e CI do SHA atual.

## Recomendação de raciocínio

Extra-alto por concorrência, risco de perda e necessidade de invariantes
reproduzíveis sem supor atomicidade de `storage`.
