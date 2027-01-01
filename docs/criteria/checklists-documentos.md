# Checklists e documentos/notas — critérios de aceite

<!-- criteria-area: checklists-documentos -->
<!-- criteria-scope: src/pages/Checklists.jsx, src/pages/Documents.jsx, src/lib/recordForms.js, src/components/Checklist.jsx, src/components/ChecklistTaskModal.jsx -->

## Critérios

### Checklists e documentos/notas

Há listas separadas de pré-viagem e bagagem. Tarefas podem ser adicionadas por modal, concluídas, editadas ou removidas; o progresso é calculado pela quantidade concluída. Documentos/notas guardam título, tipo, relação, link e texto. Essa área não faz upload de arquivos e não deve guardar credenciais ou dados sensíveis.

- **AC-CHECKLIST-01 — Tarefas:** concluir tarefa atualiza estado e contador de progresso; adicionar, editar e remover operam sobre a lista apropriada por meio de ações nomeadas, com nomes acessíveis separados para concluir, editar e remover, sem que uma ação acione outra. **Automatizado:** `src/App.test.jsx` e `src/components/Checklist.test.jsx`.
- **AC-CHECKLIST-02 — Adicionar tarefa:** cada lista abre um modal com nome obrigatório, salva o nome sem espaços externos na lista selecionada e não cria tarefas vazias ou canceladas. O diálogo recebe foco no nome, bloqueia a interação com a página ao fundo, mantém a navegação por teclado, fecha com Escape e devolve o foco ao botão de origem. **Automatizado:** `src/App.test.jsx`.
- **AC-DOCUMENTOS-01 — Referências:** exibir notas/links cadastrados e informar que não há upload de arquivos. **Automatizado:** `src/App.test.jsx`.
- **AC-DOCUMENTOS-02 — Formulário isolado:** criar e editar documentos/notas preserva título, tipo, relação, link e texto; título vazio é rejeitado sem alterar registros existentes. **Automatizado:** `src/App.test.jsx`; `src/lib/recordForms.test.js`.

## Matriz de rastreabilidade

| Crit?rio | Teste automatizado |
|---|---|
| AC-CHECKLIST-01, AC-CHECKLIST-02, AC-DOCUMENTOS-01, AC-DOCUMENTOS-02 | `src/App.test.jsx`; `src/components/Checklist.test.jsx`; `src/lib/recordForms.test.js` |
