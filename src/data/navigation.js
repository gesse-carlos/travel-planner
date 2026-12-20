export const navItems = [
  { id: 'overview', label: 'Visão geral', icon: 'grid' },
  { id: 'schedule', label: 'Cronograma', icon: 'calendar' },
  { id: 'itinerary', label: 'Roteiro diário', icon: 'list' },
  { id: 'places', label: 'Lugares e atividades', title: 'Lugares', icon: 'pin' },
  { id: 'stays', label: 'Hospedagens', icon: 'bed' },
  { id: 'transport', label: 'Transportes', icon: 'train' },
  { id: 'budget', label: 'Orçamento', icon: 'wallet' },
  { id: 'reservations', label: 'Reservas', icon: 'ticket' },
  { id: 'checklists', label: 'Checklists', icon: 'check' },
  { id: 'documents', label: 'Documentos e notas', title: 'Documentos', icon: 'file' },
];

export const getPageTitle = (page) => {
  const item = navItems.find((entry) => entry.id === page) || navItems[0];
  return `${item.title || item.label} | Rota`;
};
