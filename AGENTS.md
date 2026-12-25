# Rota — guia para agentes

O Rota é um planejador de viagens em português brasileiro. Usa React 18, Vite 6,
CSS, History API e Supabase opcional. Sem conta, os dados ficam no navegador.
Os dados iniciais são demonstrativos.

## Como retomar uma tarefa

1. Para a refatoração, confira [progresso](docs/refactoring/progress.md) e
   a etapa relevante do [plano](docs/refactoring/roadmap.md). Confira o estado
   da branch com `git status` e o diff com a base `main`.
2. Localize a área em [Funcionalidades](FUNCIONALIDADES.md). Leia o critério,
   a matriz de testes e os arquivos relacionados em `criteria-scope`. Busque
   pelo ID do critério ou símbolo antes de carregar arquivos grandes.
3. Consulte a [visão da arquitetura](docs/architecture/overview.md) para localizar
   responsabilidades e as [convenções](docs/architecture/conventions.md) ao extrair
   código. Para sessão ou gravação, leia o [contrato de estado](docs/architecture/state-management.md).
   Registre escolhas duradouras nas [decisões](docs/architecture/decisions.md).

Prefira os trechos diretamente envolvidos. [PROGRESS.md](PROGRESS.md) é um
histórico geral. Reserve sua leitura para investigar uma decisão passada.
Ao concluir uma etapa, atualize o progresso da refatoração com evidências e pendências.

## Limites da arquitetura

- `src/main.jsx` inicia a aplicação. `src/App.jsx` ainda concentra navegação,
  estado, persistência e telas. Extraia por fluxo, com ações nomeadas, regras
  puras e serviços para efeitos externos. Preserve o visual e a compatibilidade.
- Mantenha a cópia local separada de cada conta e viagem. Importar é uma ação
  explícita. Preserve rascunhos, controle de versão da RPC, RLS e Realtime.
- O catálogo de cidades é local. `api/maps-link.js` expande links curtos do
  Google Maps. O preenchimento manual funciona mesmo sem a função Vercel.

## Desenvolvimento e validação

Use Node.js 22+ e npm. Veja o [README](README.md) para configuração,
`.env.example`, privacidade e testes de integração.

```sh
npm ci
npm run dev
```

Para mudanças funcionais, atualize no mesmo PR os critérios das áreas afetadas,
o `criteria-scope` e a matriz. Preserve IDs ou crie novos. Inclua cada ID
alterado no nome de um teste novo ou modificado. Para código compartilhado,
atualize ao menos uma área relevante. Use `main` como base de cada PR.

```sh
npm test
npm run build
npm run check:criteria -- origin/main
```

O verificador compara commits até `HEAD`. Execute após o commit com a referência
`origin/main` atualizada. A CI também executa `npm run test:integration` e
`npx supabase test db` em Supabase local descartável com Docker e Supabase CLI.
Nunca aponte testes para serviços remotos.

Não exponha credenciais, tokens ou dados pessoais. Consulte o
[inventário de migrations](MIGRATIONS.md) antes de alterar o banco. Use uma
versão nova e única, preserve as já distribuídas e confirme o ambiente.
Merge e deploy não aplicam SQL remoto. Acesso ou mudanças em banco remoto
exigem pedido e autorização explícitos. Registre o que não pôde verificar.
