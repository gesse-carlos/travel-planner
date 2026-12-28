# COR-05 — D07: foco no menu móvel

**Modelo/raciocínio:** GPT-5.6, médio.

## Objetivo

Restaurar uma sequência de foco visível e controlável quando a navegação móvel
estiver fechada ou aberta.

## Evidências

Em 360 px, o menu fechado recebeu foco fora da tela e Escape não fechou o menu
aberto. O deslocamento CSS não removeu a navegação da ordem de foco.

## Escopo

Tornar navegação fechada inerte no breakpoint móvel, associar acionador e menu,
mover/devolver foco, aceitar Escape e preservar desktop, histórico e navegação.

## Exclusões

Não reestruturar o layout inteiro, criar contexto global ou alterar rotas.

## Dependências

Contrato de `AppLayout`, breakpoint, testes de navegador e foco do acionador.

## Riscos

Quebrar teclado desktop, devolver foco a elemento removido ou criar armadilha
de foco.

## Critérios de aceite

Menu fechado não expõe foco fora da tela; Escape fecha; escolha navega; foco
retorna ao acionador; histórico e desktop permanecem.

## Validações

Testar 360 px e desktop com teclado, executar suíte, build, gate e CI final.

## Recomendação de raciocínio

Médio por envolver acessibilidade e estado de UI com fronteira pequena.
