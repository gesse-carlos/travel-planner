export function describeSchemaError(error) {
  const message = error?.message || 'Erro desconhecido';
  if (['PGRST205', 'PGRST204', '42P01', '42703'].includes(error?.code) ||
      /schema cache/i.test(message)) {
    return `O banco está com o schema ausente ou desatualizado. Um administrador precisa aplicar as migrations pendentes e atualizar o cache da API (veja o README). Detalhe: ${message}`;
  }
  return message;
}
