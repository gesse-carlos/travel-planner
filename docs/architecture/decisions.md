# Decisões de arquitetura

Estas decisões orientam a refatoração. O [progresso](../refactoring/progress.md)
registra a implementação de cada etapa.

| Decisão | Motivo e consequência |
| --- | --- |
| Evoluir a aplicação React por fluxo | Reduzir a concentração em `App.jsx` preservando as telas existentes. Extrair componentes e regras quando o fluxo correspondente mudar. |
| Usar hooks especializados e transições puras | A ordem entre RPC e Realtime precisa ser reproduzível em testes. Manter estado observável em React e reservar referências para recursos como timers e assinaturas. Avaliar outra biblioteca apenas com necessidade medida. |
| Preservar o documento JSONB e a RPC versionada | A verificação de versão já é atômica. Edições em áreas diferentes ainda podem concorrer. Tratar conflitos no cliente e manter o schema, RLS e histórico na Onda 1. |
| Separar origem local, conta e viagem | Impedir que uma resposta antiga ou uma troca de sessão grave na origem errada. A importação permanece explícita. |
| Compartilhar regras e componentes pequenos | Uma regra de custo deve produzir o mesmo total em cada tela. Um campo comum deve preservar até uma opção com valor vazio. O diálogo comum concentra a navegação por teclado. |
| Passageiros e membros (R16) | Custos por pessoa usam somente a quantidade de viajantes efetivos em `trip.travelers`, com mínimo de um. Membros colaboradores e a opção `Compartilhado` não alteram esse total. |

## Questões em aberto

- **Evolução do banco.** Medir tamanho, tempo de sincronização e conflitos
  antes de propor a separação de coleções. Qualquer mudança futura deve seguir
  o [processo de migrations](../../MIGRATIONS.md).
