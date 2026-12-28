# Ciclo de manutenção pós-refatoração

Este é um plano de preparação documental. Cada código abaixo corresponde a um
PR futuro e exige uma conversa própria, branch própria e aprovação humana para
merge. O PR de preparação não implementa nenhuma correção.

## Guardrails do ciclo

- Uma execução por conversa e no máximo um PR em andamento.
- Paridade com `origin/main` antes de qualquer alteração.
- Leitura seletiva, preservação das decisões arquiteturais e nenhum subagente.
- Validação após commit e antes do push; acompanhamento da CI até o SHA atual.
- Nenhum merge automático, nenhuma alteração funcional nesta preparação e
  nenhum acesso ou migration no Supabase remoto.

Todas as unidades recomendam GPT-5.6. O raciocínio indicado é inicial e pode
ser elevado apenas pela política e pelas evidências do próprio PR.

## Fase 1 — Estabilização funcional

| Código | Escopo | Raciocínio | Dependência | Condição principal |
| --- | --- | --- | --- | --- |
| COR-01 | D02 + D05 — validação de pendências e registros | Extra-alto | Nenhuma técnica; confirmar contrato de leitura/recuperação | Não enviar dados inválidos nem derrubar a tela; exportar bruto. |
| COR-02 | D01 — concorrência de cópia local entre abas | Extra-alto | COR-01 recomendado para reutilizar validação | Conservar alterações ou sinalizar conflito recuperável. |
| COR-03 | D03 + D04 — integridade de datas e cidade | Alto | COR-01 e COR-02 concluídos | Reconciliar pai/filho e não ocultar cidade explícita. |
| COR-04 | D06 — regras de voo e impressão | Médio | COR-03 | Remover controles e texto contraditório. |
| COR-05 | D07 — foco no menu móvel | Médio | Independente; pode seguir COR-04 | Foco visível, Escape e retorno ao acionador. |

## Fase 2 — Manutenção técnica

| Código | Escopo | Raciocínio | Dependência | Condição principal |
| --- | --- | --- | --- | --- |
| MAN-01 | D08 — custo de leitura por versão e viagem | Alto | Medição antes de otimização | Otimizar somente se bytes, frequência ou tempo justificarem. |
| MAN-02 | D10 — acoplamento da composição | Alto | Manutenção concreta da tela afetada | Migrar ações nomeadas gradualmente; não fazer migração em massa. |
| MAN-03 | D11 — validade de URLs assinadas | Médio | Reprodução com relógio e cache controlados | Renovar somente se a expiração for observada. |
| MAN-04 | D12 — custo inicial conectado | Médio | Medição comparável de primeira carga | Criar orçamento e diferir carregamento somente com ganho demonstrado. |

## Fase 3 — Governança permanente

| Código | Escopo | Raciocínio | Dependência |
| --- | --- | --- | --- |
| GOV-01 | D09, quality gate e rastreabilidade | Alto | Política de execução do ciclo | Gate efetivo, testes do verificador e rastreabilidade por mudança real. |
| GOV-02 | Documentação, arquitetura, `AGENTS.md`, skills e arquivamento do ciclo anterior | Médio | GOV-01 e revisão humana das fontes | Fontes vivas claras, histórico preservado e links descobríveis. |

GOV-02 não autoriza apagar ou reescrever `docs/refactoring/`. O arquivamento é
organizacional e só pode mover arquivos se todos os links, âncoras e descoberta
da skill forem atualizados e o histórico continuar acessível.
