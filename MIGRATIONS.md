# Histórico de migrations

Este inventário registra o que foi identificado no Git, nos PRs e nas conversas disponíveis até 20/12/2026. Não é um retrato verificado do banco. Os números são identificadores de versão, não prova da data ou da ordem real de execução. A ordem abaixo é a pretendida para uma instalação nova, não uma afirmação sobre a ordem em que o usuário executou SQL.

O usuário informou que executou **todas as migrations que pediu e lhe foram enviadas**. Esse relato inclui o SQL anterior de participantes descrito abaixo; não demonstra quais arquivos foram enviados integralmente, em qual ambiente, nem quais versões constam no ledger. Um link para código não é, por si só, SQL enviado para execução. Não houve consulta a qualquer banco para este inventário.

## Arquivos presentes em `main`

Referência: `main` no commit [`a10ed6e`](https://github.com/gesse-carlos/travel-planner/commit/a10ed6e). Os links apontam para os arquivos nesta árvore. A presença em `main` e o merge de um PR **não** aplicam migrations ao banco.

| Ordem e versão/arquivo | Finalidade | Pré-requisitos | Origem e evidência |
| --- | --- | --- | --- |
| 1. [`20261219210000_shared_trip_collaboration.sql`](./supabase/migrations/20261219210000_shared_trip_collaboration.sql) | Viagens, membros, convites, RLS, RPCs e Realtime. | Supabase com Auth, schema `extensions` e publicação Realtime. | [PR #3](https://github.com/gesse-carlos/travel-planner/pull/3); relato no PR e nas conversas de aplicação anterior e conferência de objetos. Não é verificação atual nem prova do ledger. |
| 2. [`20261219213000_delete_shared_trip.sql`](./supabase/migrations/20261219213000_delete_shared_trip.sql) | RPC de exclusão de viagem pelo proprietário. | Colaboração (1). | [PR #6](https://github.com/gesse-carlos/travel-planner/pull/6). Conversa anterior relata tentativas remotas canceladas e orientação para executar o arquivo; não foi possível confirmar o conteúdo efetivamente enviado ou seu registro no ledger. |
| 3. [`20261219220000_trip_change_history.sql`](./supabase/migrations/20261219220000_trip_change_history.sql) | Histórico de alterações e autoria. | Colaboração (1). | [PR #18](https://github.com/gesse-carlos/travel-planner/pull/18), consolidado em `main` pelo [PR #21](https://github.com/gesse-carlos/travel-planner/pull/21). |
| 4. [`20261219230000_profile_icons.sql`](./supabase/migrations/20261219230000_profile_icons.sql) | Perfis e políticas para ícones de usuário. | Colaboração (1). | [PR #19](https://github.com/gesse-carlos/travel-planner/pull/19), consolidado pelo [PR #21](https://github.com/gesse-carlos/travel-planner/pull/21). |
| 5. [`20261220000000_profile_photos.sql`](./supabase/migrations/20261220000000_profile_photos.sql) | Caminho de foto, bucket Storage e políticas. | Perfis (4) e Supabase Storage. | [PR #22](https://github.com/gesse-carlos/travel-planner/pull/22). Uma solicitação posterior de qual migration executar aparece na conversa disponível, mas sem resposta SQL recuperável ali; não infira sua execução específica. |
| 6. [`20261220010000_profile_display_names.sql`](./supabase/migrations/20261220010000_profile_display_names.sql) | Nome de exibição e preenchimento de autores identificados no histórico. | Histórico (3) e perfis (4). | [PR #26](https://github.com/gesse-carlos/travel-planner/pull/26). A versão `20261220010000` pertence a este arquivo em `main`. |
| 7. [`20261220020000_trip_participants.sql`](./supabase/migrations/20261220020000_trip_participants.sql) | RPC autorizada de participantes, usando nome do perfil, ícone e foto. | Colaboração (1), perfis (4), fotos (5) e nomes (6). | [PR #27](https://github.com/gesse-carlos/travel-planner/pull/27), já mesclado em `main`. A versão substituta foi compartilhada por link de código, não como SQL para execução; **não se presume executada**. |

O único PR aberto identificado na consulta, [#28](https://github.com/gesse-carlos/travel-planner/pull/28), não altera arquivos SQL. O estado dos PRs pode mudar após esta coleta; atualize esta seção ao incorporar outra migration. Arquivos em `supabase/tests` são testes, não migrations.

## Migration desta alteração

O branch desta funcionalidade adiciona [`20261220030000_trip_icons.sql`](./supabase/migrations/20261220030000_trip_icons.sql), planejada como a próxima migration após as sete entradas acima. Ela adiciona o caminho da imagem à viagem, cria o bucket privado `trip-icons`, permite leitura apenas aos membros autorizados, restringe upload e remoção ao proprietário e fornece uma RPC de atualização com controle otimista de versão. Depende de viagens, membros e Supabase Storage. Esta migration **não foi aplicada a nenhum ambiente remoto**; sua presença no branch ou um futuro merge não comprova aplicação. Registre evidências de envio, execução e ledger somente após confirmação pelo administrador do ambiente.

## SQL manual anterior de participantes

Na conversa principal, em 20/12/2026 às 04:07 UTC, foi enviado diretamente ao usuário um `create function public.get_trip_participants(p_trip_id uuid)`, seguido de `revoke`, `grant` e `notify`. O relato geral do usuário confirma sua execução; o banco, o instante efetivo e o registro no ledger não foram verificados. O texto corresponde à versão histórica [`20261220010000_trip_participants.sql` no commit `40fc547`](https://github.com/gesse-carlos/travel-planner/blob/40fc547/supabase/migrations/20261220010000_trip_participants.sql), que não é um arquivo da árvore atual.

A versão antiga usa metadados da conta para o nome e cria a função com `create function`; a [versão atual](./supabase/migrations/20261220020000_trip_participants.sql) usa também `profile.display_name` e `create or replace function`. A versão antiga foi compartilhada antes da renomeação e da integração com nomes de perfil. A versão `20261220010000` antiga colide com a versão **diferente** do arquivo de nomes em `main`; uma entrada desse número no ledger, sozinha, não prova qual conteúdo foi aplicado. A função também pode já existir mesmo sem entrada no ledger. Não execute novamente a versão antiga e não presuma que a atual ou seus pré-requisitos já estejam aplicados.

Fora desse SQL, a busca nas conversas disponíveis não recuperou outro bloco SQL completo enviado diretamente. A orientação para executar um arquivo não prova que seu conteúdo foi enviado; conversas indisponíveis ou truncadas podem conter outras instruções. Assim, não é possível garantir a cobertura completa, atribuir versões ou estabelecer a ordem real de outros comandos manuais. Não se adicionou arquivo artificial nem se alterou migration para representar esses eventos.

## Comparação segura: arquivos, ledger e schema

Este procedimento é para um administrador autorizado, no ambiente correto, em uma sessão de **somente leitura**. Não inclui comandos de conexão, credenciais nem identificadores de projeto. Confirme o destino por um canal seguro; não publique resultados que contenham dados ou informações de conexão. Um banco novo descartável pode ser usado para ensaiar; não use `reset` em ambiente com dados a preservar.

1. Na revisão local desejada, liste os arquivos e confira nomes/versões duplicadas:

   ```powershell
   Get-ChildItem .\supabase\migrations\*.sql | Sort-Object Name | Select-Object -ExpandProperty Name
   ```

2. No editor SQL do ambiente autorizado, leia o ledger do Supabase. Se a tabela ou permissão não existir, registre a limitação e pare; ausência de registro **não** comprova ausência de SQL manual.

   ```sql
   select version, name
   from supabase_migrations.schema_migrations
   order by version;
   ```

3. Compare cada versão e nome com os arquivos e investigue entradas só locais, só remotas, nomes diferentes e a colisão `20261220010000`. A versão e o nome não garantem que o SQL executado seja idêntico ao arquivo. Compare também definições, políticas, permissões e efeitos esperados, inclusive alterações em dados; a existência de um objeto isolado não prova que a migration completa foi aplicada.
4. Para a função em conflito e seus pré-requisitos, as consultas abaixo são somente de leitura. Uma função ausente não prova que os demais objetos da migration estejam ausentes; uma função presente não identifica automaticamente sua versão. Reveja o SQL completo de cada arquivo e inspecione também suas demais tabelas, colunas, triggers, constraints, políticas, grants, bucket e publicação Realtime conforme necessário.

   ```sql
   select to_regprocedure('public.get_trip_participants(uuid)') as funcao;

   select pg_get_functiondef(p.oid) as definicao,
          p.prosecdef as security_definer,
          p.proconfig as configuracao,
          p.proacl as permissoes
   from pg_proc p
   where p.oid = to_regprocedure('public.get_trip_participants(uuid)');

   select table_name, column_name, data_type, is_nullable
   from information_schema.columns
   where table_schema = 'public'
     and ((table_name = 'user_profiles' and column_name in ('icon', 'photo_path', 'display_name'))
       or table_name in ('trips', 'trip_members', 'trip_invitations', 'trip_change_history'))
   order by table_name, ordinal_position;

   select schemaname, tablename, policyname, roles, cmd, qual, with_check
   from pg_policies
   where schemaname in ('public', 'storage')
     and tablename in ('trips', 'trip_members', 'trip_invitations',
                       'trip_change_history', 'user_profiles', 'objects')
   order by schemaname, tablename, policyname;
   ```

5. Registre evidências e divergências sem dados pessoais. Antes de qualquer mudança, obtenha backup validado, revise impactos e teste uma cópia descartável. Se schema e ledger divergirem, planeje reconciliação específica revisada por responsável: compare o SQL realmente executado, dependências, efeitos e permissões antes de qualquer ajuste de ledger ou migration corretiva. Não marque versões como aplicadas apenas para fazer a lista coincidir, não edite arquivos históricos e não reaplique SQL cegamente. Se a equivalência não puder ser demonstrada, mantenha a divergência em aberto.

## Registrar mudanças futuras

Crie uma nova migration com versão única e crescente em `supabase/migrations`, sem editar migrations já distribuídas. Revise dependências e compatibilidade com instalações existentes; valide em Supabase local descartável e documente limitações. Atualize este inventário no mesmo PR com link, finalidade, pré-requisitos, origem, evidência de envio/aplicação e eventuais divergências entre SQL manual e ledger. Registre separadamente relato do usuário, evidência técnica e o que permanece desconhecido; não inclua dados pessoais nem credenciais. Após revisão e implantação autorizada, registre a evidência apropriada sem presumir que o merge aplicou SQL.
