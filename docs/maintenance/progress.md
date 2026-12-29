# Progresso do ciclo de manutenção

## Estado do ciclo

- Refatoração anterior: 17/17 etapas concluídas; `main` em `1d82ecc` após o
  merge do PR #84.
- Auditoria pós-refatoração: aprovada e registrada em [audit.md](audit.md).
- Estado atual: COR-03 (D03 + D04) implementada no PR #88 e aguardando
  aprovação humana; COR-04, demais COR, MAN e GOV permanecem não iniciadas.
- Próxima execução elegível após o merge humano deste PR: COR-04, condicionada
  ao merge deste PR e à confirmação de que não há PR concorrente; não iniciá-la
  nesta conversa.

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

## COR-01 — D02 + D05

- A reprodução pré-correção confirmou que uma pendência com `activities`
  incompatível era normalizada para lista vazia e ficava elegível para RPC, e
  que `activities[0].name` como objeto derrubava a montagem de `/lugares`.
- A implementação valida o documento bruto antes de normalizar ou enviar,
  encaminha pendências e registros incompatíveis à recuperação, mantém a cópia
  original exportável e preserva áreas ausentes de legados compatíveis e listas
  vazias intencionais.
- Não foram alterados schema, migrations, dependências ou Supabase remoto.

## COR-02 — D01

- A reprodução pré-correção leu a mesma cópia em duas abas, aplicou alterações
  distintas e gravou sem comparar a origem; o resultado final foi `['0', 'B',
  '0']`, sem alerta, e a alteração da primeira aba foi perdida.
- A implementação reutiliza `isTripDocument`/`normalizeTripState` de COR-01,
  compara a origem antes e depois da leitura, gravação, reparo e reinício,
  mantém o rascunho em memória e abre recuperação com exportação e escolha
  entre a cópia atual e o rascunho. Eventos `storage` consultam o valor atual,
  não `event.newValue`, para ignorar respostas atrasadas sem substituir a
  cópia vigente. As pendências compartilhadas continuam nas chaves existentes
  separadas por conta e viagem.
- Testes direcionados: 120 aprovados em `src/App.test.jsx`,
  `src/TripManager.test.jsx` e `src/TripSync.test.jsx`. `npm test`: 293
  aprovados em 46 arquivos. `npm run build`: 157 módulos transformados.
- O gate `npm run check:criteria -- origin/main` aprovou após o commit
  `1b847c4`; o PR aberto é o [#87](https://github.com/gesse-carlos/travel-planner/pull/87).
  A CI `quality-gate` do SHA passou no rerun, incluindo testes unitários,
  build, integração local e pgTAP em Supabase descartável. A primeira tentativa
  falhou por porta `55432` ocupada no runner, sem relação com o código; o rerun
  concluiu todas as etapas com sucesso. Permanece pendente somente a aprovação
  humana para merge. Não foram alterados migrations, schema, dependências ou
  Supabase remoto.

## COR-03 — D03 + D04

- A reprodução pré-correção confirmou R09: editar Roma de 01–03 para 05–07
  deixava o bate-volta de Pisa em 02/01. Também confirmou R15: uma atividade
  explícita em Roma no dia da visita a Milão era associada a Milão quando ambas
  tinham país Itália; sem país, o conflito aparecia.
- A implementação centraliza `reconcileDayTrips` para edição e redistribuição:
  a visita acompanha o deslocamento relativo da etapa-pai, é limitada ao novo
  intervalo e perde vínculo quando a etapa-pai deixa de ser destino. A regra
  `matchesStopLocation` prioriza cidade explícita e usa país somente quando a
  cidade está ausente, inclusive em hospedagens, atividades e registros de
  visitas repetidas.
- Testes direcionados: 123 aprovados em cronograma, agenda, hospedagens e
  `App`. `npm test`: 299 aprovados em 46 arquivos. `npm run build`: 157
  módulos transformados.
- Commits de implementação e rastreabilidade: `480dbb0` e `c664c82`. O gate
  `npm run check:criteria -- origin/main` aprovou e a CI `quality-gate` passou
  no SHA publicado `c664c82`; o PR aberto é o [#88](https://github.com/gesse-carlos/travel-planner/pull/88),
  aguardando aprovação humana para merge.
- Não foram alterados modelo JSONB, migrations, schema, dependências,
  viagens remotas ou Supabase remoto.

## COR-04 — D06

- Removidos da impressão o texto contraditório sobre voos ocuparem um dia
  alocado e, do cronograma, os controles de ± dia para etapas do tipo voo.
  Trecho, legenda, deslocamento local preferencial e o cálculo existente de
  dias/datas foram preservados; destinos e dados legados continuam cobertos.
- Testes direcionados: 100 aprovados em `src/App.test.jsx` e
  `src/components/TripPrintDocument.test.jsx`.
- `npm test`: 300 aprovados em 46 arquivos. `npm run build`: 157 módulos.
- O gate `npm run check:criteria -- origin/main` aprovou. O PR é o
  [#89](https://github.com/gesse-carlos/travel-planner/pull/89), publicado no
  SHA `c164db8`; a CI `quality-gate` concluiu com sucesso nesse SHA. Permanece
  pendente somente a aprovação humana para merge.
