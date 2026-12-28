# MAN-01 — D08: custo de leitura por versão e viagem

**Modelo/raciocínio:** GPT-5.6, alto.

## Objetivo

Medir o custo real de leituras, bytes, frequência, tempo e documentos por conta
antes de decidir se há otimização necessária.

## Evidências

Eventos que alteraram apenas favorito produziram leituras adicionais de perfis;
a lista de viagens também retorna estados completos e o resumo recalcula fora
da visão geral.

## Escopo

Instrumentar ou medir em ambiente comparável, separar invalidações relevantes e
formular recomendação baseada em evidência. Se justificado, propor lista
resumida/detalhe sob demanda em PR delimitado.

## Exclusões

Não otimizar por tamanho da raiz, não alterar RLS, schema, Supabase remoto ou
assumir latência de produção a partir do profiler jsdom.

## Dependências

Identidade ativa, seleção de viagem, reconexão, estratégia de perfis e métricas
comparáveis.

## Riscos

Otimizar prematuramente, perder atualização de nome/foto/permissão ou medir
ambiente não representativo.

## Critérios de aceite

Relatório registra bytes, frequência, tempos e amostra; qualquer otimização é
condicional a limiar definido e preserva invalidação correta.

## Validações

Repetir cenário de D08, revisar métricas e só então testar mudança autorizada;
suíte, build, gate e CI se houver alteração.

## Recomendação de raciocínio

Alto por exigir decisão baseada em evidência e preservar consistência de
identidade, perfil e reconexão.
