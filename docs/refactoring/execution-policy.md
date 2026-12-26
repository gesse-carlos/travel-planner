# Política de execução da refatoração

- Uma conversa trata de um PR; há no máximo um PR em execução por vez.
- Não usar subagentes por padrão e não executar implementações em paralelo.
- Ler apenas o contexto mínimo: instruções, roadmap, progresso, especificação
  do PR, decisões arquiteturais e arquivos diretamente relacionados.
- Reutilizar decisões existentes; não refazer a auditoria nem criar dependência
  sem necessidade demonstrada.
- Preservar implementações parciais, aparência e comportamento da aplicação.
- Usar testes direcionados durante o desenvolvimento e a suíte completa na
  validação final. Correções de CI pertencem à mesma branch quando necessárias.
- Atualizar obrigatoriamente `progress.md` com estado, evidências e pendências.
- Após interrupção, recuperar branch, diff, testes e artefatos parciais descritos
  no progresso antes de continuar.
- Evitar alterações fora do escopo e não iniciar automaticamente o PR seguinte.
- Abrir cada PR contra `main`; merge exige aprovação humana.
- Não modificar Supabase remoto, schema, RLS ou migrations durante a Onda 1.
