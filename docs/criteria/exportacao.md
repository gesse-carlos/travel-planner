# Exportação — critérios de aceite

<!-- criteria-area: exportacao -->
<!-- criteria-scope: src/components/TripPrintDocument.jsx -->

## Critérios

### Exportação

“Exportar PDF” abre a impressão do navegador com um documento próprio da viagem, independentemente da seção aberta; o usuário escolhe imprimir ou salvar como PDF. O documento reúne o cronograma e os registros preenchidos, sem controles de edição. Não há geração de PDF no servidor.

- **AC-PDF-01 — Impressão:** acionar exportação abre o fluxo de impressão do navegador. **Automatizado:** `src/App.test.jsx` verifica a chamada a `window.print`.
- **AC-PDF-02 — Cronograma de leitura:** apresentar nome, período, duração em dias e noites e etapas com Check-in → Check-out e diárias calculadas (destino), partida → chegada sem diárias (voo/transporte) ou data sem pernoite e etapa-pai (bate-volta), além de uma legenda impressa não contraditória, sem diálogos ou controles editáveis. **Automatizado:** `src/components/TripPrintDocument.test.jsx` e `src/App.test.jsx`.
- **AC-PDF-03 — Conteúdo da viagem:** incluir registros e notas preenchidos, tarefas e seus estados, deslocamentos locais preferenciais sem duplicar alternativas não preferenciais e sem controles editáveis, preservando quebras, espaços e linhas vazias das notas de hospedagem como texto na impressão. **Automatizado:** `src/components/TripPrintDocument.test.jsx`; paginação visual depende do navegador de impressão.
- **AC-PDF-04 — Trecho de voo:** imprimir o trecho informado junto à etapa de voo/transporte. **Automatizado:** `src/components/TripPrintDocument.test.jsx`.

## Matriz de rastreabilidade

| Critério | Teste automatizado |
|---|---|
| AC-PDF-01 | `src/App.test.jsx` |
| AC-PDF-02 | `src/App.test.jsx`; `src/components/TripPrintDocument.test.jsx` |
| AC-PDF-03 | `src/components/TripPrintDocument.test.jsx` |
| AC-PDF-04 | `src/components/TripPrintDocument.test.jsx` |
