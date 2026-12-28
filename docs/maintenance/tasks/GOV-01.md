# GOV-01 — D09: quality gate e rastreabilidade

**Modelo/raciocínio:** GPT-5.6, alto.

## Objetivo

Garantir que o gate reflita a alteração efetiva, preserve a validação após
commit e registre rastreabilidade sem aceitar apenas um ID preexistente.

## Evidências

O verificador exige documento de área, mas pode buscar o ID no conteúdo inteiro
do teste e aceitar rastreabilidade nominal. O gate verde pode coexistir com R09
ou D06; `AGENTS.md` também orientava procurar a próxima etapa após o ciclo.

## Escopo

Revisar comportamento do verificador, adicionar testes de casos sem alteração
relevante, documentar a ordem pós-commit e separar processo permanente do
histórico.

## Exclusões

Não alterar correções funcionais, critérios de produto sem necessidade,
histórico de merges ou decisões arquiteturais.

## Dependências

Script `check-acceptance-criteria`, nove áreas de critérios, CI e políticas de
execução dos ciclos.

## Riscos

Bloquear documentação legítima, criar falso negativo ou tornar o gate dependente
de convenções não documentadas.

## Critérios de aceite

O gate identifica a mudança efetiva, tem testes para ausência de caso relevante,
mantém `origin/main` como base e a CI executa o resultado no SHA atual.

## Validações

Testar fixtures positivas/negativas, executar gate, suíte, build e CI com
relatório do SHA.

## Recomendação de raciocínio

Alto por afetar confiança em todos os PRs futuros e a rastreabilidade do ciclo.
