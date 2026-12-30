# Auditoria pós-refatoração do Rota

Registro versionado da auditoria anexada `Auditoria-Rota-pos-refatoracao.md`,
aprovada para orientar o ciclo de manutenção. A auditoria cobre a transição de
`01b3984` para `main 1d82ecc` e confirma o encerramento das quatro ondas e das
17 etapas. Este arquivo preserva a decisão e as evidências necessárias ao
planejamento; não constitui uma nova auditoria.

## Decisão

Executar somente correções pontuais, mantendo a arquitetura React, hooks, RPC
versionada e documento JSONB. A prioridade é proteger dados locais e
pendências, corrigir a integridade do cronograma e concluir impressão e
teclado. Não iniciar uma nova onda ampla, não separar o JSONB e não alterar
Supabase, migrations, RLS ou schema sem decisão e evidência próprias.

O estado da auditoria é: 12 achados corrigidos, 2 parciais, 1 aberto e 1
decisão validada entre R01 e R16. Não há P0 confirmado. D01–D03 representam os
riscos de maior impacto; D08, D10, D11 e D12 permanecem condicionados a
medições ou reprodução adicional quando indicado abaixo.

## Achados que orientam o ciclo

| ID | Severidade | Situação e evidência | Direção aprovada |
| --- | --- | --- | --- |
| D01 | P1 | Duas abas podem substituir alterações locais sem alerta. | Serializar ou comparar a escrita por origem, preservar rascunho e oferecer conflito recuperável. |
| D02 | P1 | Pendência compatível na versão pode conter área inválida e ser reenviada como lista vazia. | Validar conteúdo bruto antes de normalizar ou enviar; bloquear e exportar o original. |
| D03 | P1 | Edição de etapa-pai não reconcilia bate-volta filho. | Aplicar a mesma regra de datas na edição e na redistribuição. |
| D04 | P2 | País pode ocultar conflito de cidade explícita entre visitas. | Priorizar cidade e intervalo; usar país apenas na ausência de cidade. |
| D05 | P2 | Registro interno inválido pode derrubar a tela ao renderizar um objeto. | Reutilizar a validação de D02 antes de montar ou importar. |
| D06 | P2 | Impressão mantém frase contraditória e voo exibe controles desativados. | Remover contradição e controles; preservar trecho, legenda e deslocamento. |
| D07 | P2 | Menu móvel fechado permanece na ordem de foco e Escape não fecha. | Tornar a navegação inerte fechada, associar acionador, mover/devolver foco e aceitar Escape. |
| D08 | P2 | Leituras de perfis e documentos podem repetir-se por versão. | Medir bytes, frequência e tempo antes de decidir qualquer otimização. |
| D09 | P2 | Gate pode aceitar rastreabilidade nominal e instruções ainda apontam para a próxima etapa. | Tornar rastreabilidade efetiva, preservar o gate pós-commit e separar processo permanente do histórico. |
| D10 | P3 | Composição ainda passa documento e setters para páginas. | Evoluir para ações nomeadas somente junto de manutenção concreta e evidência de ganho. |
| D11 | P3 | URL assinada pode expirar em sessão longa; não reproduzido. | Testar com relógio/recurso fora do cache; renovar somente se a falha for confirmada. |
| D12 | P3 | JS conectado medido em 585,27 kB. | Criar medição/orçamento; avaliar carregamento diferido somente se o ganho for demonstrado. |

## Recomendações de continuidade

1. D02 + D05, antes de restaurar ou reenviar dados.
2. D01, concorrência entre abas, reutilizando a validação anterior.
3. D03 + D04, integridade de datas e conflitos de cidade.
4. D06, contrato de voos e impressão.
5. D07, foco e teclado móvel.

As unidades D08–D12 são manutenção técnica ou governança. Uma otimização só
fica autorizada depois da evidência prevista na ficha correspondente. Um
achado condicional não deve ser transformado em implementação por suposição.

## Limites preservados

As provas não atestam Supabase remoto, carga real, dispositivos físicos,
leitor de tela, impressão física, todos os navegadores, RLS implantada ou
prevalência dos dados defeituosos. A CI histórica usou Supabase descartável.
Os números de estrutura e build não são, isoladamente, justificativa para
reestruturação. O histórico de `docs/refactoring/` permanece congelado e deve
ser consultado como registro, não reescrito como se os achados já estivessem
corrigidos.
