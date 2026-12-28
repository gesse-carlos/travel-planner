# GOV-02 — documentação, arquitetura, agentes, skills e arquivamento

**Modelo/raciocínio:** GPT-5.6, médio.

## Objetivo

Manter fontes vivas curtas e descobríveis, marcar o ciclo de refatoração como
histórico e alinhar `AGENTS.md`, arquitetura e skill ao ciclo de manutenção.

## Evidências

O material de refatoração ainda é o caminho principal de orientação; a
auditoria recomenda distinguir implementação real de diretórios propostos,
registrar chaves v2 no estado e arquivar sem apagar o histórico.

## Escopo

Atualizar índice e links, distinguir histórico de fontes vivas, revisar mapa da
arquitetura e instruções de agentes/skill, e mover material somente se todos os
links e descoberta forem preservados.

## Exclusões

Não apagar, reescrever ou duplicar entregas históricas, não alterar código,
dependências, migrations ou decisões existentes.

## Dependências

GOV-01, revisão de links/âncoras e aprovação humana para qualquer arquivamento
físico.

## Riscos

Quebrar links, esconder instruções, duplicar políticas ou fazer o histórico
parecer corrigido quando não foi.

## Critérios de aceite

Fontes vivas identificam o ciclo ativo; `docs/refactoring/` continua acessível;
links, âncoras e skill funcionam; não há alteração funcional.

## Validações

Buscar links relativos, revisar descoberta da skill, `git diff --check`, testes
e build, gate pós-commit e CI.

## Recomendação de raciocínio

Médio por envolver organização e preservação de histórico, com escopo não
funcional e riscos de navegação.
