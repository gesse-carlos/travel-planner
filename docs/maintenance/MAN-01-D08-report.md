# MAN-01 — D08: relatório de medição de leituras

## Escopo e método

Esta execução mediu somente o custo observável no limite dos serviços de
leitura, sem otimizar o produto. O harness
[`scripts/maintenance/man-01-read-cost.test.js`](../../scripts/maintenance/man-01-read-cost.test.js)
repetiu dez vezes uma amostra controlada com uma viagem ativa na versão 14,
uma segunda viagem na versão 3, três perfis, três participantes e uma página
de vinte alterações.

`bytes` é o tamanho UTF-8 do JSON retornado pelo serviço, sem cabeçalhos,
compressão ou TLS. `durationMs` é o tempo do adaptador de serviço no Vitest;
não representa latência de produção nem inclui rede, RLS ou banco remoto.

## Amostra medida

| Fluxo | Viagem | Versão | Bytes por leitura | Frequência no harness | Tempo médio (ms) | Tempo mínimo–máximo (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Cópia local | — | — | 937 | 10 | 0,018 | 0,007–0,055 |
| Lista compartilhada | todas | 14 e 3 | 2.144 | 10 | 0,157 | 0,038–1,114 |
| Viagem selecionada | `trip-a` | 14 | 1.074 | 10 | 0,116 | 0,033–0,654 |
| Perfis | `trip-a` | 14 | 235 | 10 | 0,096 | 0,012–0,485 |
| Participantes | `trip-a` | 14 | 223 | 10 | 0,023 | 0,004–0,163 |
| Histórico — primeira página | `trip-a` | 14 | 2.169 | 10 | 0,091 | 0,039–0,257 |

A lista retornou 2.144 bytes no total: 1.074 bytes para `trip-a` (versão 14)
e 1.067 bytes para `trip-b` (versão 3). O cenário compartilhado completo
(lista, viagem selecionada, perfis, participantes e primeira página do
histórico) somou 5.845 bytes lógicos por amostra; a leitura local somou 937
bytes.

## Frequência observada no código

- A cópia local pronta faz três `localStorage.getItem` para validar uma leitura
  estável; cópia ausente e respostas inválidas encerram antes de todas as
  validações.
- `listSharedTrips` ocorre uma vez ao carregar/repetir o workspace e uma
  segunda vez quando um convite é aceito com sucesso.
- A viagem selecionada é confirmada uma vez após cada conexão Realtime; uma
  atualização `UPDATE` válida entrega o documento do evento sem nova leitura.
- `fetchProfiles` depende de usuário, viagem ativa, versão da viagem e retry.
  Assim, uma troca de versão da viagem pode repetir a leitura de todos os
  perfis visíveis para a conta.
- Participantes são lidos ao selecionar a viagem e novamente a cada abertura
  da lista, porque a aceitação de convite não altera `trips.version`.
- O histórico é lido ao mudar viagem, versão ou revisão do perfil. A primeira
  leitura traz até vinte registros; páginas seguintes são sob demanda.

## Decisão

Não há evidência suficiente para otimizar nesta unidade. A amostra mede o
payload lógico e o custo do adaptador em teste, mas não mede rede ou banco em
ambiente representativo. Os números confirmam onde a frequência potencial é
maior (perfis por versão e histórico por versão/revisão), porém não fornecem
um limiar de bytes, frequência ou tempo de produção que autorize alterar
invalidações, separar lista/detalhe ou mudar o contrato compartilhado.

Nenhuma otimização, dependência, alteração de schema, migration ou acesso ao
Supabase remoto foi introduzido. `docs/refactoring/` permaneceu inalterado.
