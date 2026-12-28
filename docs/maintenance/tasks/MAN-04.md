# MAN-04 — D12: custo inicial conectado

**Modelo/raciocínio:** GPT-5.6, médio.

## Objetivo

Criar um orçamento observável para a primeira carga conectada e detectar
crescimento sem transformar a medição em carregamento diferido automático.

## Evidências

O build conectado medido tem JS único de 585,27 kB. Isso não prova impacto de
tempo percebido nem justifica divisão do bundle isoladamente.

## Escopo

Definir ambiente comparável, medir primeira carga e registrar limiar/variação;
avaliar carregamento diferido somente se o ganho for demonstrável.

## Exclusões

Não otimizar por contagem de linhas, não alterar funcionalidade ou dependências
sem evidência, e não usar credenciais reais.

## Dependências

Build com parâmetros públicos fictícios e métrica reproduzível.

## Riscos

Orçamento ruidoso, regressão de rota, custo de rede maior ou falsa precisão.

## Critérios de aceite

Existe medição repetível e limiar documentado; qualquer split é opcional,
condicional e validado nas rotas afetadas.

## Validações

Repetir build conectado fictício, comparar resultados e executar suíte/build/CI
se o orçamento ou código for alterado.

## Recomendação de raciocínio

Médio por ser uma medição de baixo risco antes de qualquer otimização.
