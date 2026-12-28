# Plano de refatoração do Rota

**Plano concluído em 28/12/2026.** Consulte os [merges por etapa](progress.md#entregas-por-onda)
e a [validação final](progress.md#validação-final).

Os números abaixo identificam as 17 etapas do plano original. Os códigos R
remetem aos cenários da auditoria sobre `01b3984`.

## Onda 1 — fundações

Preservar o desenho das telas, o formato compartilhado e as políticas atuais.
A onda dispensa migrations. Seguir 01 → 02 → 03 → 04. A etapa 05 pode avançar
após a 01, independentemente das etapas 02 a 04.

| PR | Escopo | Evidência esperada |
| --- | --- | --- |
| 01 | Documentação e orientação para agentes | Links e escopos revisados, arquitetura atual e proposta identificadas. |
| 02 | Sessão e armazenamento | Saída externa, falha ao sair, pendências por conta e viagem e erro de leitura preservam a origem e os dados (R01, R02, R05, R06). |
| 03 | Serviços Supabase | Acesso ao cliente isolado e testes dos contratos de entrada, resposta e erro, sem mudar RPCs ou permissões. |
| 04 | Sincronização e estado | Restaurar conflitos, ordenar confirmações, proteger edições concorrentes, compartilhar consulta de participantes e exportar o último rascunho (R03, R04, R07, R12, R14). |
| 05 | Componentes comuns de interface | Preservar valor vazio ao selecionar custo separado e padronizar foco, Tab, Escape e retorno ao acionador nos diálogos (R10, R11). |

## Ondas seguintes

| Onda | PR | Fluxo e objetivo |
| --- | --- | --- |
| 2 | 06 | Orçamento. Unificar totais e decidir a regra de passageiros (R16). |
| 2 | 07 | Cronograma. Reconciliar bate-voltas e visitas repetidas à mesma cidade (R09, R15). |
| 2 | 08 | Checklists. Reunir ações e edição de tarefas. |
| 2 | 09 | Documentos e reservas. Isolar formulários e regras de cada registro. |
| 2 | 10 | Conta e perfil. Consolidar ações e edição de identidade. |
| 3 | 11 | Transportes. Separar trechos, deslocamentos e importação de links. |
| 3 | 12 | Hospedagens. Isolar a conciliação com as etapas da viagem. |
| 3 | 13 | Roteiro e atividades. Corrigir navegação entre meses (R08). |
| 3 | 14 | Visão geral. Reutilizar resumos calculados pelas áreas. |
| 3 | 15 | Impressão. Conferir deslocamentos e legenda de voos (R13). |
| 4 | 16 | Layout e CSS. Separar composição e estilos preservando temas e impressão. |
| 4 | 17 | Desempenho e revisão. Comparar consultas e tamanho do build e revisar os fluxos completos. |

As [convenções de validação](../architecture/conventions.md) descrevem os
critérios de verificação de cada etapa.
