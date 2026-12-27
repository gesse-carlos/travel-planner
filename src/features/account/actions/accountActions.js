export const createSignOutAction = ({ hasPendingChanges, confirm, session, isCurrentSession, setSigningOut, setCloudError }) => async () => {
  if (hasPendingChanges()) {
    setCloudError('Resolva ou baixe a cópia de alterações pendentes antes de sair da conta.');
    return;
  }
  if (!await confirm({ title: 'Sair da conta', confirmLabel: 'Sair', message: 'Sair da conta? As alterações salvas já estão na viagem compartilhada.' })) return;
  if (hasPendingChanges()) {
    setCloudError('Resolva ou baixe a cópia de alterações pendentes antes de sair da conta.');
    return;
  }
  setSigningOut(true);
  try {
    await session.signOut();
  } catch (error) {
    if (!isCurrentSession()) return;
    setSigningOut(false);
    setCloudError(error.message || 'Não foi possível sair da conta.');
  }
};
