# Progresso do ciclo de manutenção

## Estado do ciclo

- Refatoração anterior: 17/17 etapas concluídas; `main` em `1d82ecc` após o
  merge do PR #84.
- Auditoria pós-refatoração: aprovada e registrada em [audit.md](audit.md).
- Estabilização concluída nos PRs #86 a #90. MAN-01 foi concluída no PR #91
  com a medição de D08, sem otimização.
- Próxima unidade planejada — [MAN-02](tasks/MAN-02.md), condicionada a uma
  demanda funcional concreta em uma tela. Sem essa demanda, limite a retomada
  à verificação da pendência, conforme o [encerramento](execution-policy.md#encerramento).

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
  `1b847c4`; o PR [#87](https://github.com/gesse-carlos/travel-planner/pull/87)
  foi mergeado em `c168f26` após o SHA final publicado `2565c4a`.
  A CI `quality-gate` do SHA passou no rerun, incluindo testes unitários,
  build, integração local e pgTAP em Supabase descartável. A primeira tentativa
  falhou por porta `55432` ocupada no runner, sem relação com o código; o rerun
  concluiu todas as etapas com sucesso. Não foram alterados migrations,
  schema, dependências ou Supabase remoto.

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
  no SHA publicado `c664c82`; o PR [#88](https://github.com/gesse-carlos/travel-planner/pull/88)
  foi mergeado em `2ea9f45` após o SHA final publicado `73bef1d`.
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
- O gate `npm run check:criteria -- origin/main` aprovou. O PR
  [#89](https://github.com/gesse-carlos/travel-planner/pull/89) foi mergeado em
  `e8833bd` após o SHA final publicado `05d8d2d`; a CI `quality-gate` concluiu
  com sucesso no run 192 desse SHA.

## Reconciliação com o GitHub — PRs #85–#89

Conferidos no GitHub em 2026-12-29: todos os PRs abaixo estão fechados e
mergeados em `main`; os SHAs de merge e os SHAs finais publicados coincidem
com o histórico local atualizado. Cada execução `CI / quality-gate` terminou
com sucesso, incluindo critérios, testes unitários, build, integração local e
testes de banco em Supabase descartável.

| PR | Unidade | SHA final publicado | SHA do merge em `main` | CI / quality-gate |
| --- | --- | --- | --- | --- |
| [#85](https://github.com/gesse-carlos/travel-planner/pull/85) | Preparação documental | `ffa68eb0954d5c460f44a2eb8ceb5202ff4c85ec` | `02b6987500cecadd5c37ace947208623613cd4db` | [run 181](https://github.com/gesse-carlos/travel-planner/actions/runs/52242235264) — sucesso |
| [#86](https://github.com/gesse-carlos/travel-planner/pull/86) | COR-01 | `96ce54bfebe0c3371d4538cfca53f335222a8a49` | `7a007a07f8ac71eb61f1a8f649b3505af07bf48d` | [run 183](https://github.com/gesse-carlos/travel-planner/actions/runs/52324833202) — sucesso |
| [#87](https://github.com/gesse-carlos/travel-planner/pull/87) | COR-02 | `2565c4aff13612ae7e3abdbcc29411a2875f5905` | `c168f26a71c6880d0e8b3dcb33e78a159eceba2a` | [run 186](https://github.com/gesse-carlos/travel-planner/actions/runs/52338178998) — sucesso |
| [#88](https://github.com/gesse-carlos/travel-planner/pull/88) | COR-03 | `73bef1d9120ee3a32b697972f82bb0e54e2207ea` | `2ea9f459bdb8c454ceb9df22780a17feab929437` | [run 189](https://github.com/gesse-carlos/travel-planner/actions/runs/52453622603) — sucesso |
| [#89](https://github.com/gesse-carlos/travel-planner/pull/89) | COR-04 | `05d8d2d6bd0a9920afa7710170917ec25af159ea` | `e8833bd014c0098a8fc8c74cb3637c767d1112b1` | [run 192](https://github.com/gesse-carlos/travel-planner/actions/runs/52457807927) — sucesso |

Os registros detalhados acima permanecem como histórico; esta reconciliação
corrige o estado de merge e a evidência remota sem alterar `docs/refactoring/`.

## COR-05 — D07 (concluído)

- Base confirmada antes da edição: `origin/main` em
  `e8833bd014c0098a8fc8c74cb3637c767d1112b1`; branch:
  `fix/cor-05-mobile-focus`.
- Reprodução pré-correção em Chromium real com viewport 360 × 800: o primeiro
  `.nav-link` recebia foco com retângulo fora da viewport (`left: -268.5`,
  `right: -29.5`) e Escape mantinha `sidebar-open` e o backdrop.
- A correção em curso torna a sidebar fechada inerte somente até 780 px,
  associa acionador/menu com `aria-controls` e `aria-expanded`, move o foco ao
  abrir, fecha com Escape/backdrop/seleção, devolve o foco ao acionador e
  ressincroniza a inércia ao mudar entre larguras. O histórico e a navegação
  permanecem no contrato existente.
- Teste direcionado: 98 testes aprovados em `src/components/AppLayout.test.jsx`,
  `src/App.test.jsx` e `src/lib/routes.test.js`. `npm test`: 301 testes
  aprovados em 47 arquivos. `npm run build`: 157 módulos transformados;
  `git diff --check`: aprovado.
- Navegador real: em 360 × 800, o menu fechado não aceitou foco, a abertura
  focou “Visão geral”, Tab/Shift+Tab percorreram “Cronograma” e “Visão geral”,
  Escape fechou e devolveu o foco a “Abrir navegação”. Em 1280 × 720, a
  sidebar ficou não inerte, o acionador permaneceu oculto, a seleção abriu
  `/cronograma` e voltar restaurou `/` e “Visão geral | Rota”. A validação de
  360 px usou Chromium real em viewport explícito; a janela gráfica compartilhada
  não aceitou ser reduzida a 360 px, limitação visual registrada.
- O PR [#90](https://github.com/gesse-carlos/travel-planner/pull/90) foi
  mergeado manualmente contra `main` com o SHA
  `9aae91a7f86a8f62c1e4bf0975299229f564ada5`. A CI `quality-gate` do
  [run 196](https://github.com/gesse-carlos/travel-planner/actions/runs/52464676384)
  concluiu com sucesso no SHA final publicado
  `29682b3977d476440630eb624a353c9e6817e592`, incluindo critérios, testes,
  build, integração local e pgTAP em Supabase descartável.

## MAN-01 — D08 (concluída)

- O [PR #91](https://github.com/gesse-carlos/travel-planner/pull/91) entrou
  em `main` no merge `10f38abd6a8ad9d24372bca82b914d69fddbad78`.
  A [CI 198](https://github.com/gesse-carlos/travel-planner/actions/runs/52467417910)
  aprovou o SHA final `deb2c87370d4cee98a406c73bf251d75a6bcd839` e a
  [CI 199](https://github.com/gesse-carlos/travel-planner/actions/runs/52468397966)
  aprovou o merge.
- Base confirmada após o merge do PR #90: `HEAD` e `origin/main` em
  `9aae91a7f86a8f62c1e4bf0975299229f564ada5`; o checkout estava limpo antes
  da branch.
- O harness repetiu dez vezes leituras locais e compartilhadas de uma amostra
  controlada e registrou bytes UTF-8, frequência, tempo do adaptador, viagem e
  versão. O relatório completo está em
  [`MAN-01-D08-report.md`](MAN-01-D08-report.md).
- A medição confirmou payloads de 937 bytes locais, 2.144 bytes na lista,
  1.074 bytes na viagem selecionada, 235 bytes de perfis, 223 bytes de
  participantes e 2.169 bytes na primeira página do histórico. Não houve
  evidência representativa de produção para autorizar otimização.
- Não foram alterados `src/`, dependências, schema, migrations, Supabase
  remoto ou `docs/refactoring/`.

## Apoio documental — encerramento da manutenção

- Guia, skill e política passaram a exigir que o prompt de cada execução
  preserve a entrega da próxima unidade, modelo e raciocínio. Esta correção
  documental não inicia MAN-02 nem conclui as unidades de governança.
- Validação local em `10f38ab` com as alterações documentais — links e
  âncoras internos conferidos, dez transições do plano verificadas contra a
  política de modelo, 302 testes aprovados em 48 arquivos e build aprovado.
