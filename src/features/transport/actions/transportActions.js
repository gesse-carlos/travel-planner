export const createTransportActions = ({ openForm, newId }) => ({
  duplicateMovement: (movement) => openForm('localMovement', null, {
    ...movement,
    id: undefined,
    name: '',
    routeKey: movement.routeKey || movement.id,
    preferred: false,
  }),

  invertMovement: (movement) => openForm('localMovement', null, {
    ...movement,
    id: undefined,
    name: '',
    routeKey: newId(),
    from: movement.to,
    to: movement.from,
    waypoints: [...(movement.waypoints || [])].reverse(),
    routePoints: [...(movement.routePoints || [])].reverse(),
    mapsUrl: '',
    walkingRoute: null,
    category: ({
      'Aeroporto → hospedagem': 'Hospedagem → aeroporto',
      'Estação → hospedagem': 'Hospedagem → estação',
      'Hospedagem → atividade': 'Atividade → hospedagem',
      'Atividade → hospedagem': 'Hospedagem → atividade',
    })[movement.category] || movement.category,
    boardingPoint: movement.arrivalPoint || '',
    arrivalPoint: movement.boardingPoint || '',
    preferred: true,
  }),

  duplicateTransport: (transport) => openForm('transport', null, {
    ...transport,
    id: undefined,
    name: '',
    includeInBudget: transport.includeInBudget ?? true,
  }),

  invertTransport: (transport) => openForm('transport', null, {
    ...transport,
    id: undefined,
    name: '',
    from: transport.to,
    to: transport.from,
    departurePoint: transport.arrivalPoint || '',
    arrivalPoint: transport.departurePoint || '',
    includeInBudget: transport.includeInBudget ?? true,
  }),

  planTransfer: (suggestion) => openForm('localMovement', null, {
    from: suggestion.from,
    to: suggestion.to,
    city: suggestion.city,
    country: suggestion.country,
    date: suggestion.date,
    name: suggestion.title,
    category: suggestion.type === 'arrival'
      ? (suggestion.pointType === 'Aeroporto' ? 'Aeroporto → hospedagem' : suggestion.pointType === 'Estação ferroviária' ? 'Estação → hospedagem' : 'Personalizado')
      : (suggestion.pointType === 'Aeroporto' ? 'Hospedagem → aeroporto' : suggestion.pointType === 'Estação ferroviária' ? 'Hospedagem → estação' : 'Personalizado'),
    includeInBudget: true,
    preferred: true,
  }),
});
