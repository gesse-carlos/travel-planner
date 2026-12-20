export const SHARED_TRAVELER_SELECTION = 'shared';

const MEMBER_SELECTION_PREFIX = 'member:';
const LEGACY_SELECTION_PREFIX = 'legacy:';
const LOCAL_SELECTION_PREFIX = 'local:';

const getMemberName = (member) => {
  const name = String(member?.display_name || '').trim();
  const id = String(member?.user_id || '').trim();

  if (!name || name.toLocaleLowerCase() === 'usuário sem nome') {
    return `Usuário sem nome (${id.slice(-6) || 'ID indisponível'})`;
  }

  return name;
};

const getMemberSelection = (id) => `${MEMBER_SELECTION_PREFIX}${id}`;

export const getBudgetTravelerSelection = (item) => {
  if (item?.travelerId) {
    return getMemberSelection(item.travelerId);
  }

  if (item?.traveler && item.traveler !== 'Compartilhado') {
    return `${LEGACY_SELECTION_PREFIX}${item.traveler}`;
  }

  return SHARED_TRAVELER_SELECTION;
};

export const buildBudgetTravelerOptions = ({
  sharedTrip,
  members = [],
  localTravelers = [],
  status = 'ready',
  item,
}) => {
  const options = [];

  if (sharedTrip) {
    const seenIds = new Set();
    members.forEach((member) => {
      const id = String(member?.user_id || '').trim();
      if (!id || seenIds.has(id)) return;
      seenIds.add(id);
      options.push({
        value: getMemberSelection(id),
        label: getMemberName(member),
      });
    });
  } else {
    const seenNames = new Set();
    localTravelers.forEach((traveler) => {
      const name = String(traveler || '').trim();
      if (!name || seenNames.has(name)) return;
      seenNames.add(name);
      options.push({
        value: `${LOCAL_SELECTION_PREFIX}${encodeURIComponent(name)}`,
        label: name,
      });
    });
  }

  if (item?.travelerId && !options.some((option) => option.value === getBudgetTravelerSelection(item))) {
    const id = String(item.travelerId);
    const snapshot = item.traveler && item.traveler !== 'Compartilhado'
      ? item.traveler
      : `Membro ${id.slice(-6) || 'sem nome'}`;
    const statusLabel = sharedTrip && status === 'ready'
      ? 'membro removido'
      : status === 'loading'
        ? 'verificando membro'
        : status === 'error'
          ? 'membro não verificado'
          : 'membro indisponível';
    options.unshift({
      value: getMemberSelection(id),
      label: `${snapshot} (${statusLabel})`,
      disabled: true,
    });
  } else if (
    !item?.travelerId
    && item?.traveler
    && item.traveler !== 'Compartilhado'
    && !options.some((option) => option.value === getBudgetTravelerSelection(item))
  ) {
    options.push({
      value: getBudgetTravelerSelection(item),
      label: `${item.traveler} (registro antigo)`,
    });
  }

  options.push({
    value: SHARED_TRAVELER_SELECTION,
    label: 'Compartilhado',
  });

  return options;
};

export const resolveBudgetTravelerSelection = ({
  selection,
  item,
  sharedTrip,
  members = [],
  localTravelers = [],
  status = 'ready',
}) => {
  if (selection === SHARED_TRAVELER_SELECTION) {
    return { traveler: 'Compartilhado', travelerId: null };
  }

  if (selection?.startsWith(MEMBER_SELECTION_PREFIX)) {
    const id = selection.slice(MEMBER_SELECTION_PREFIX.length);
    const member = members.find((candidate) => String(candidate?.user_id || '') === id);
    if (member) {
      return { traveler: getMemberName(member), travelerId: id };
    }

    if (item?.travelerId === id) {
      return {
        traveler: item.traveler || '',
        travelerId: id,
      };
    }

    const reason = status === 'error'
      ? 'Os participantes não puderam ser verificados.'
      : sharedTrip && status === 'ready'
        ? 'Este participante não está mais na viagem.'
        : 'Este participante não está disponível.';
    throw new Error(`${reason} Escolha Compartilhado ou tente carregar os participantes novamente.`);
  }

  if (selection?.startsWith(LOCAL_SELECTION_PREFIX)) {
    let name;
    try {
      name = decodeURIComponent(selection.slice(LOCAL_SELECTION_PREFIX.length));
    } catch {
      throw new Error('O viajante selecionado é inválido. Escolha um nome novamente.');
    }

    if (localTravelers.some((traveler) => String(traveler || '').trim() === name)) {
      return { traveler: name, travelerId: null };
    }

    if (!item?.travelerId && item?.traveler === name) {
      return { traveler: name, travelerId: null };
    }

    throw new Error('Este viajante não está mais disponível. Escolha outro nome ou Compartilhado.');
  }

  if (selection?.startsWith(LEGACY_SELECTION_PREFIX)) {
    const name = selection.slice(LEGACY_SELECTION_PREFIX.length);
    if (!item?.travelerId && item?.traveler === name) {
      return { traveler: name, travelerId: null };
    }
  }

  throw new Error('Escolha um viajante válido ou Compartilhado.');
};

export const getBudgetTravelerLabel = ({
  item,
  members = [],
  sharedTrip,
  status = 'ready',
}) => {
  if (!item?.travelerId) {
    return item?.traveler || 'Compartilhado';
  }

  const member = members.find(
    (candidate) => String(candidate?.user_id || '') === String(item.travelerId),
  );
  if (member) return getMemberName(member);

  const id = String(item.travelerId);
  const snapshot = item.traveler && item.traveler !== 'Compartilhado'
    ? item.traveler
    : `Membro ${id.slice(-6) || 'sem nome'}`;
  if (sharedTrip && status === 'ready') return `${snapshot} (membro removido)`;
  if (status === 'loading') return `${snapshot} (verificando membro)`;
  if (status === 'error') return `${snapshot} (membro não verificado)`;
  return `${snapshot} (membro indisponível)`;
};
