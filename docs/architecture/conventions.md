# Convenções de implementação

## Ao extrair um fluxo

- Extraia uma responsabilidade com seus testes. Preserve os caminhos antigos
  enquanto houver consumidores. Separe formatação ampla de correção funcional.
- Monte páginas como elementos React. Mantenha filtros e campos perto de quem
  os usa. Passe ações como `onToggleFavorite(id)` em vez do setter da viagem.
- Mantenha cálculos, validações e transições em funções puras testáveis sem DOM.
  Gere IDs e horários ao criar ações. Evite efeitos dentro de atualizadores.
- Isole rede e armazenamento em serviços. Hooks cuidam de assinaturas,
  cancelamento e limpeza. Confira a identidade ativa ao receber respostas tardias.
- Componentes comuns recebem propriedades explícitas. Um diálogo gerencia nome
  acessível, foco, teclado e retorno ao acionador. A área decide o que salvar.
- Preserve textos em português, URLs diretas, temas, responsividade e impressão.
  Ao mover CSS, confira a ordem da cascata e as regras de impressão.

## Como validar

1. Consulte a área em [Funcionalidades](../../FUNCIONALIDADES.md). Para cada
   arquivo funcional criado ou movido, revise os caminhos em `criteria-scope`
   de todas as áreas afetadas. O verificador atual aceita `src/` e `supabase/`.
   Para `api/maps-link.js`, confira também `src/lib/googleMapsRoute.test.js`.
2. Atualize critério e matriz no mesmo PR. Preserve o ID e inclua-o no título
   de um teste alterado. Um teste de regressão deve exigir o resultado correto,
   mesmo quando o diagnóstico da auditoria demonstrava a falha.
3. Teste regras isoladas e o fluxo afetado. Em operações assíncronas, controle
   a ordem das respostas e cubra erro, repetição e troca de viagem.
4. Execute `npm test`, `npm run build` e, após o commit,
   `npm run check:criteria -- origin/main`. Veja no [README](../../README.md)
   como testar a integração com Supabase local descartável.
5. Abra cada PR contra `main`. Registre escopo, evidências e verificações
   pendentes no [progresso da refatoração](../refactoring/progress.md).
