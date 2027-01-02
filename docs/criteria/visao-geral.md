# Dados locais e visão geral — critérios de aceite

<!-- criteria-area: visao-geral -->
<!-- criteria-scope: src/pages/Overview.jsx, src/lib/dashboard.js, src/components/LocalTripRecovery.jsx, src/data/tripValidation.js, src/trip/storage/localTripStorage.js, src/trip/storage/downloadJson.js, src/lib/stops.js -->

## Critérios

### Dados locais e visão geral

Sem sessão compartilhada ativa, o estado do planejador é salvo no `localStorage` deste navegador. O primeiro uso mostra uma viagem e tarefas/atividades demonstrativas. A visão geral resume datas, dias, etapas, países, hospedagens, orçamento, próximos registros e pendências. Comentários são anotações simples e locais; no modo compartilhado ficam no estado JSON da viagem, sem autoria individual ou conversa em tempo real própria.

- **AC-LOCAL-01 — Persistência local.** Alterações sem conta reaparecem neste navegador. Ao abrir uma cópia válida, corrigir ligações de custo gravadas como `[object Object]` sem preencher áreas ausentes nem substituir uma cópia alterada durante a leitura. Leituras, reparos, gravações e reinícios com origem modificada por outra aba não substituem a cópia atual silenciosamente: preservam o rascunho, permitem exportar os conteúdos e oferecem escolha recuperável. Somente a ausência de dados inicia automaticamente a demonstração. A validação ocorre sobre o bruto antes da normalização: registros internos incompatíveis não montam a tela, preservam o original para download e exigem confirmação antes de reiniciar. Listas vazias intencionais e áreas ausentes de legados compatíveis continuam válidas. Uma leitura bloqueada permite tentar de novo sem gravar. Em falha de gravação, sinalizar o erro e permitir baixar a edição em memória. **Automatizado** em `src/App.test.jsx` e `src/TripManager.test.jsx`.
- **AC-VISAO-01 — Resumo e comentários:** a visão geral deriva seus totais e próximos itens dos registros; comentário vazio não é incluído e uma anotação adicionada pode ser removida. O resumo mostra dias e noites, e a barra de diárias não conta bate-voltas nem voos/transportes, que aparecem na lista como "bate-volta" e "voo" (AC-CRONO-11 e AC-CRONO-12). **Automatizado:** `src/App.test.jsx` e `src/lib/nightCoverage.test.js`.
- **AC-VISAO-05 — Composição dos resumos:** a visão geral compõe datas, agenda, pendências, hospedagens e totais a partir do resumo compartilhado dos seletores de cronograma e orçamento, sem recalcular regras de área. **Automatizado:** `src/lib/dashboard.test.js`.
- **AC-VISAO-04 — Totais do orçamento:** os resumos na visão geral usam reais (BRL), inclusive quando a viagem mantém uma referência monetária legada diferente; custos de deslocamento seguem as mesmas regras de inclusão e vínculo da página de orçamento. **Automatizado:** `src/App.test.jsx`.
- **AC-VISAO-02 — Identidade da viagem:** o ícone vetorial ou personalizado da viagem ativa aparece na visão geral e na navegação; a imagem de viagens compartilhadas é assinada e sincronizada para membros autorizados, enquanto viagens locais e antigas preservam o ícone/fallback existente. **Automatizado:** `src/IconsIntegration.test.jsx`; **integração local:** `tests/integration/shared-trips.test.js`.
- **AC-VISAO-03 — Proporção do ícone:** o avatar da viagem no cabeçalho da visão geral acompanha a escala do título sem alterar outros avatares; ícones vetoriais e fallback mantêm proporção, e o avatar reduz em telas de até 480 px. **Automatizado:** `src/pages/Overview.test.jsx` verifica as regras de tamanho para desktop e móvel; **verificação visual manual:** cabeçalho em desktop e móvel.
- **AC-VIAJANTES-01 — Participantes:** em viagem compartilhada, o cabeçalho conta membros efetivos, incluindo proprietário, e abre uma lista acessível com nome disponível, ícone ou foto e fallback para perfil ausente. Escape ou dispensar fora do painel fecha a lista e devolve o foco ao acionador. Convites não aceitos não contam; falhas são informadas com opção de repetição. Somente membros podem consultar participantes. No modo local, usa a lista do planejamento. **Automatizado:** `src/components/TripParticipants.test.jsx` e `src/TripManager.test.jsx`; **integração local:** `tests/integration/shared-trips.test.js`.

## Matriz de rastreabilidade

| Critério | Teste automatizado |
|---|---|
| AC-LOCAL-01 | `src/App.test.jsx` (persistência, concorrência entre abas, recuperação e vínculos antigos), `src/TripManager.test.jsx` |
| AC-VISAO-01 | `src/App.test.jsx` |
| AC-VISAO-05 | `src/lib/dashboard.test.js` |
| AC-VISAO-04 | `src/App.test.jsx` |
| AC-VISAO-02 | `src/IconsIntegration.test.jsx`; `tests/integration/shared-trips.test.js` |
| AC-VISAO-03 | `src/pages/Overview.test.jsx` |
| AC-VIAJANTES-01 | `src/components/TripParticipants.test.jsx`, `src/TripManager.test.jsx`; `tests/integration/shared-trips.test.js` |
