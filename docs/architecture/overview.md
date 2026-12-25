# Arquitetura do Rota

## Como localizar o fluxo atual

Na base `01b3984`, [main.jsx](../../src/main.jsx) monta o React e
[App.jsx](../../src/App.jsx) coordena as dez páginas, os formulários, a conta,
a viagem ativa, a persistência e a impressão.

| Tarefa | Ponto de entrada |
| --- | --- |
| Resolver URL, título e menu | `src/lib/routes.js`, `src/data/navigation.js` e History API. `vercel.json` configura o retorno à SPA. |
| Alterar uma tela ou diálogo | `src/pages/`, `src/components/` e `src/assets/styles.css`. A raiz ainda define campos e ações de vários formulários. |
| Entender uma viagem | `src/data/trip.js` contém demonstração, criação vazia e normalização. Regras em `src/lib/` incluem `stops.js`, `movements.js`, `stayDates.js` e `budgetTravelers.js`. |
| Investigar uma gravação | `App.jsx` coordena navegador, Auth e Realtime. `src/lib/supabase.js` cria o cliente quando configurado. Confira o [contrato de estado](state-management.md). |
| Importar pontos de uma rota | `src/lib/googleMapsRoute.js` interpreta links. [maps-link.js](../../api/maps-link.js) consulta o redirecionamento de links curtos do Google Maps. O [catálogo de cidades](../../README.md#catálogo-de-cidades) é local. |

A viagem compartilhada usa um documento JSONB em `trips.state`. A RPC
`save_shared_trip` verifica membro e versão esperada na gravação. As políticas
RLS limitam leituras. Realtime comunica atualizações. Fotos de perfil são
públicas e ícones de viagem usam URLs assinadas de um bucket privado.

## Organização de destino

Introduzir os módulos conforme o [plano](../refactoring/roadmap.md), somente
ao extrair uma responsabilidade. A tabela orienta novos caminhos em `src/`.

| Destino proposto | Responsabilidade |
| --- | --- |
| `app/` | Compor sessão, navegação, páginas, mensagens e layout. |
| `trip/model/` | Normalizar documentos e aplicar ações de domínio. |
| `trip/storage/` e `trip/sync/` | Isolar I/O do navegador e da nuvem e coordenar revisões e conflitos. |
| `features/<área>/` | Reunir página, formulários, ações, seletores e testes de cada fluxo. |
| `shared/ui/` | Manter campos, diálogos e outros componentes sem regras de viagem. |
| `shared/infra/` | Inicializar integrações usadas por mais de uma área. |

A aplicação compõe as áreas. Páginas recebem dados e ações. Regras puras
consomem parâmetros. Serviços encapsulam efeitos externos. Para compartilhar um
cálculo, exponha a função do domínio e evite importar uma página em outra.
