# MAN-03 — D11: validade de URLs assinadas

**Modelo/raciocínio:** GPT-5.6, médio.

## Objetivo

Determinar se uma URL assinada expira em sessão longa e, somente se confirmado,
renovar de forma limitada e segura.

## Evidências

Ícones são assinados por uma hora e renovados por identidade/disponibilidade;
expiração observável ainda não foi reproduzida.

## Escopo

Testar relógio simulado, recurso fora do cache, identidade ativa e uma tentativa
limitada de renovação se a falha existir.

## Exclusões

Não presumir falha, aumentar validade indiscriminadamente, alterar bucket,
permissões ou Supabase remoto.

## Dependências

Armazenamento privado, cache e fluxo de identidade do #83.

## Riscos

Loops de requisição, ícone errado entre viagens ou mascaramento de erro real.

## Critérios de aceite

Sem falha reproduzida, registrar “não implementar”. Com falha, uma renovação
limitada preserva identidade e não repete indefinidamente.

## Validações

Teste com relógio/cache, suíte, build e gate/CI se houver mudança.

## Recomendação de raciocínio

Médio, condicionado a uma prova pequena e isolada.
