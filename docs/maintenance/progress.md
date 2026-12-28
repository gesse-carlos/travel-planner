# Progresso do ciclo de manutenção

## Estado do ciclo

- Refatoração anterior: 17/17 etapas concluídas; `main` em `1d82ecc` após o
  merge do PR #84.
- Auditoria pós-refatoração: aprovada e registrada em [audit.md](audit.md).
- Estado atual: preparação documental em execução; nenhuma COR, MAN ou GOV foi
  iniciada.
- Próxima execução elegível após o merge desta preparação: COR-01, condicionada
  ao merge humano deste PR e à confirmação de que não há PR concorrente.

## Entregas planejadas

O [roadmap](roadmap.md) organiza cinco correções funcionais, quatro unidades
de manutenção técnica e duas unidades de governança. As fichas em
[`tasks/`](tasks/) são especificações de execução, não evidência de que as
unidades foram iniciadas ou concluídas.

## Evidência e validação do PR de preparação

Este PR deve registrar, sem alterar código funcional:

- paridade da base com `origin/main` antes da edição;
- somente arquivos documentais, `AGENTS.md` e a skill de refatoração no diff;
- `git diff --check` e revisão de links/âncoras;
- `npm test`, `npm run build` e `npm run check:criteria -- origin/main` conforme
  a política, registrando quando o gate for não aplicável por ser documental;
- CI / quality-gate concluída com sucesso no SHA publicado;
- aprovação humana e ausência de merge automático.

As correções futuras devem atualizar este arquivo com reprodução, validação,
SHA, CI e pendências da própria unidade. Não reescrever o histórico de
`docs/refactoring/progress.md` para antecipar resultados.
