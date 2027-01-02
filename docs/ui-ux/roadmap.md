# Plano de implementação de UI/UX

[Progresso](progress.md) · [Execução](execution-policy.md) · [Modelo](model-policy.md) · [Evidências](README.md)

**Plano concluído com a integração da UI-05 no [PR #103](https://github.com/gesse-carlos/travel-planner/pull/103).**
As cinco unidades trataram de recuperação de dados, acessibilidade, uso por
toque, adaptação à largura disponível e contraste. O [registro de encerramento](progress.md)
reúne os commits, as validações e as limitações de cada entrega.

## Unidades e ordem de implementação

As prioridades de implementação vão de P0 (mais alta) a P2. Elas orientam
o trabalho dentro de cada unidade. Os blocos P0 a P3 do [índice](README.md)
identificam a ordem dos ensaios anteriores e conservam sua classificação.

| Ficha | Resultado esperado | Prioridade por achado | Condição ou proteção |
| --- | --- | --- | --- |
| [UI-01](tasks/UI-01.md) | Reconhecer o salvamento e corrigir erros no diálogo ativo | P0 · UX-01, UX-02 | Integrada no [PR #98](https://github.com/gesse-carlos/travel-planner/pull/98). Preservar recuperação e rascunhos. |
| [UI-02](tasks/UI-02.md) | Saber a data e a página atuais, usar abas pelo teclado e distinguir ações das tarefas | P0 · UX-03 / P1 · UX-04 / P2 · NOVO-RD-02, UX-08 | Confirmar a base integrada e proteger as ações independentes do checklist. |
| [UI-03](tasks/UI-03.md) | Alcançar controles e ações de formulário e recuperar o foco | P1 · UX-05, UX-06, UX-07 / P2 · NOVO-RD-01, NOVO-RD-03 | Medir alvos e testar o histórico real com dados controlados. Preservar a recuperação da UI-01. |
| [UI-04](tasks/UI-04.md) | Identificar viagens e comparar dados sem perder contexto ao mudar de largura | P1 · UX-09, UX-11 / P2 · UX-10, UX-12 | Reproduzir cortes e excessos antes de editar. Conferir o foco com a navegação da UI-02. |
| [UI-05](tasks/UI-05.md) | Ler textos e identificar estados nos dois temas | P1 · NOVO-RD-04 | Repetir as medições na revisão atual e verificar a função de cada indicador. |

As fichas preservam as condições de medição e o escopo de cada PR funcional.
A preparação e o encerramento documentais ficam fora da contagem.
Não há próxima unidade prevista. As [validações pendentes](progress.md#validações-pendentes)
pertencem às entregas existentes.

## Como interpretar a cobertura

- O [diagnóstico inicial](diagnostico-inicial.md) preserva UX-01 a UX-12. A
  [memória](README.md) registra as investigações P0 a P3, inclusive as parciais.
  Os 16 itens examinados incluem comportamentos que já funcionaram.
- NOVO-RD-01 a NOVO-RD-04 são candidatos provisórios. Servem de evidência
  para as fichas e não criam IDs de aceite. NOVO-RD-03 orienta a medição
  transversal de controles. A [P3 local](evidencias/p3-local.md) documenta
  um experimento isolado.
- A ficha da UI-02 reúne o escopo completo. O calendário é uma das frentes.
  Preservar um fluxo verificado pode exigir apenas testes e evidências.
- Este plano mantém as [decisões arquiteturais](../architecture/decisions.md).
  A [manutenção técnica](../maintenance/roadmap.md) segue seu próprio plano.
  MAN-02 continua condicionada a uma necessidade concreta e a autorização própria.
