# MAN-02 — D10: acoplamento da composição

**Modelo/raciocínio:** GPT-5.6, alto.

## Objetivo

Reduzir passagem de documento completo e setters para telas quando uma mudança
concreta justificar ações nomeadas e fronteiras menores.

## Evidências

`App.jsx`, `Overview` e `Places` ainda expõem documento/setters; o acoplamento
é uma preferência arquitetural, não um defeito que autorize migração em massa.

## Escopo

Escolher uma tela motivada por manutenção, introduzir ações explícitas e
componentes conforme necessário, mantendo composição e comportamento.

## Exclusões

Não converter todas as páginas, criar contexto global, mover CSS em massa ou
alterar decisões arquiteturais sem ganho demonstrado.

## Dependências

PR funcional concreto, testes de navegação/formulários e convenções da
arquitetura.

## Riscos

Remontagem, perda de foco, novos ciclos, props incompletas ou regressão de
formulários.

## Critérios de aceite

O fluxo escolhido recebe ações mínimas e explícitas, testes preservam o
comportamento e nenhuma migração sem justificativa entra no PR.

## Validações

Medir fronteira antes/depois, testes direcionados, suíte, build, gate e CI.

## Recomendação de raciocínio

Alto para respeitar evolução incremental e evitar uma refatoração estrutural
sem evidência.
