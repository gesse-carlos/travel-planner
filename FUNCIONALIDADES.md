# Funcionalidades e critérios de aceite — Rota

Este arquivo é o índice dos critérios de aceite do aplicativo. Os dados iniciais de “Eurotrip 2027” são demonstrativos, não cotações nem reservas verificadas. Os critérios e seus mapeamentos para testes ficam nos documentos por área para que mudanças independentes não disputem este catálogo central.

## Regra de manutenção

Ao adicionar ou alterar comportamento, atualize na mesma mudança o documento da área correspondente em [`docs/criteria/`](./docs/criteria/): descreva o comportamento entregue, preserve os IDs existentes ou crie IDs novos e estáveis, e mantenha o mapeamento entre critérios e testes automatizados. Um teste do critério novo ou alterado deve incluir o mesmo ID no nome do caso. Critérios que ainda dependem de validação manual ou infraestrutura externa devem estar identificados como tal.

O documento da área declara seus arquivos funcionais em `criteria-scope`. Quando um desses arquivos mudar, o CI exige atualização do documento correspondente e um teste alterado/adicionado para cada ID de critério alterado. Mudanças em arquivos compartilhados também exigem atualização de pelo menos um documento de área relevante. O CI valida os links deste índice, o formato dos documentos e os IDs; documentação ausente ou malformada reprova o gate. O check obrigatório continua bloqueando o merge quando falha ou está pendente.

### Como acrescentar uma funcionalidade

1. Identifique a área abaixo e edite somente seu documento em `docs/criteria/`.
2. Atualize os critérios e a matriz de rastreabilidade no mesmo arquivo; use IDs novos para comportamentos novos e mantenha estáveis os IDs existentes.
3. Atualize ou adicione o teste automatizado, incluindo o ID do critério no nome do caso.
4. Se a implementação usar um novo arquivo funcional, acrescente seu caminho à lista `criteria-scope` da área.
5. Execute `npm test`, `npm run build` e `npm run check:criteria -- origin/main`.

Não é necessário editar este índice para mudanças de comportamento dentro de uma área existente. Atualize-o somente ao adicionar, remover ou renomear uma área, mantendo os links e os slugs de metadados consistentes.

## Áreas

- [Interface e navegação](./docs/criteria/interface.md)
- [Dados locais e visão geral](./docs/criteria/visao-geral.md)
- [Cronograma de destinos](./docs/criteria/cronograma.md)
- [Roteiro diário e lugares/atividades](./docs/criteria/roteiro-lugares.md)
- [Hospedagens e transportes](./docs/criteria/hospedagens-transportes.md)
- [Orçamento e reservas](./docs/criteria/orcamento-reservas.md)
- [Checklists e documentos/notas](./docs/criteria/checklists-documentos.md)
- [Exportação](./docs/criteria/exportacao.md)
- [Conta e colaboração](./docs/criteria/conta-colaboracao.md)

## Limites conhecidos

- O app pode extrair pontos de links do Google Maps. Datas, tarifas, distâncias, horários, reservas e câmbio dependem de preenchimento manual. Não há geocodificação nem cálculo automático de rotas.
- Dados iniciais não são fontes de viagem verificadas.
- Convites não disparam email automático; o compartilhamento do link é manual.
- Documentos são apenas referências e notas; arquivos não são enviados para Storage.
- Conteúdo compartilhado usa um documento JSONB versionado, e não tabelas por cada registro.
- A gestão de várias viagens requer Supabase configurado e uma conta autenticada; sem isso, o app permanece no modo local. Convites continuam dependendo de conta confirmada com o email convidado.
- Testes de integração exigem Docker e Supabase CLI local; não usam URL, chave, conta nem dados de produção.
