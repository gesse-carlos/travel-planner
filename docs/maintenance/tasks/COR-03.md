# COR-03 — D03 e D04: integridade de datas

**Modelo/raciocínio:** GPT-5.6, alto.

## Objetivo

Aplicar a mesma reconciliação de etapas-pai/filho e de visitas repetidas em
edição, redistribuição e alertas de cidade.

## Evidências

D03 deixou Pisa em 02/01 ao editar Roma de 01–03 para 05–07. D04 aceitou
atividade em Roma no dia 4 quando o país Itália ocultou o conflito com Milão;
sem país, o alerta apareceu.

## Escopo

Unificar regra pura de intervalos, deslocamento relativo, encurtamento,
remoção, mudança de tipo e equivalência de cidade; priorizar cidade explícita
e usar país apenas na ausência de cidade.

## Exclusões

Não alterar modelo JSONB, viagens remotas, funcionalidades não relacionadas ou
otimizações de leitura.

## Dependências

COR-01 e COR-02 concluídos; contratos de `stops`, `schedule`, check-out,
legados e edição concorrente.

## Riscos

Apagar vínculo válido, alterar datas históricas ou criar divergência entre
formulário, redistribuição e critérios.

## Critérios de aceite

Pisa acompanha o novo intervalo; encurtar/remover/trocar tipo respeita o
contrato; Roma no dia 7 não alerta e no dia 4 alerta com ou sem país quando a
cidade explícita conflita.

## Validações

Reproduzir R09/R15, cobrir casos adjacentes e legados, executar testes, build,
gate e CI no SHA final.

## Recomendação de raciocínio

Alto por dependência entre múltiplos caminhos de datas e risco de regressão
semântica.
