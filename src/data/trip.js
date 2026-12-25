import { normalizeStops } from '../lib/stops.js';

export const initialState = {
  trip: {
    name: 'Eurotrip 2027',
    startDate: '2027-11-26',
    totalDays: 19,
    budgetCurrency: 'BRL',
    travelers: ['Você', 'Viajante 2'],
  },
  dayNotes: {},
  comments: [],
  stops: [
    { id: 'out', name: 'Voo de ida', city: 'Brasil → Londres', country: 'flight', days: 1, type: 'flight' },
    { id: 'london', name: 'Londres', city: 'Londres', country: 'uk', days: 4, type: 'destination' },
    { id: 'france', name: 'França', city: 'França', country: 'fr', days: 3, type: 'destination' },
    { id: 'amsterdam', name: 'Amsterdã', city: 'Amsterdã', country: 'nl', days: 3, type: 'destination' },
    { id: 'switzerland', name: 'Suíça', city: 'Suíça', country: 'ch', days: 1, type: 'destination' },
    { id: 'milan', name: 'Milão e bate-voltas', city: 'Milão', country: 'it', days: 3, type: 'destination' },
    { id: 'rome', name: 'Roma', city: 'Roma', country: 'it', days: 5, type: 'destination' },
    { id: 'back', name: 'Retorno ao Brasil', city: 'Roma → Brasil', country: 'flight', days: 1, type: 'flight' },
  ],
  activities: [
    { id: 'idea-1', name: 'Passeio pelo centro histórico', city: 'Londres', country: 'Reino Unido', category: 'Passeio', date: '', time: '', price: '', currency: 'EUR', priority: 'Média', link: '', notes: 'Ideia demonstrativa — confirme horários e valores.' },
    { id: 'idea-2', name: 'Restaurante para pesquisar', city: 'Roma', country: 'Itália', category: 'Gastronomia', date: '', time: '', price: '', currency: 'EUR', priority: 'Média', link: '', notes: 'Adicione o endereço e a reserva quando escolher.' },
  ],
  stays: [],
  transports: [],
  localMovements: [],
  reservations: [],
  budgets: [],
  prepTasks: [
    { id: 'p1', text: 'Verificar validade do passaporte e requisitos de entrada', category: 'Documentos', done: false },
    { id: 'p2', text: 'Pesquisar seguro-viagem e guardar a apólice', category: 'Documentos', done: false },
    { id: 'p3', text: 'Confirmar voos, hospedagens e transportes', category: 'Reservas', done: false },
    { id: 'p4', text: 'Planejar bagagem e transporte local', category: 'Preparação', done: false },
    { id: 'p5', text: 'Baixar mapas offline e salvar contatos de emergência', category: 'Preparação', done: false },
    { id: 'p6', text: 'Conferir meios de pagamento, moeda e conectividade', category: 'Preparação', done: false },
  ],
  packingTasks: [
    ...['Documentos', 'Cartões e carteira', 'Celular e carregadores', 'Adaptadores', 'Roupas adequadas ao clima', 'Calçados confortáveis', 'Higiene pessoal', 'Medicamentos de uso pessoal', 'Mochila', 'Garrafa reutilizável'].map((text, index) => ({ id: `b${index}`, text, category: 'Bagagem', done: false })),
  ],
  documents: [],
};

// O seletor antigo serializava a opção de despesa separada como texto de objeto.
const normalizeMovements = (items) => Array.isArray(items)
  ? items.map(item => item?.linkedBudgetId === '[object Object]' ? { ...item, linkedBudgetId: '' } : item)
  : [];

export const normalizeTripState = (saved = {}) => ({
  ...initialState,
  ...saved,
  trip: { ...initialState.trip, ...(saved.trip || {}) },
  dayNotes: saved.dayNotes && typeof saved.dayNotes === 'object' ? saved.dayNotes : {},
  comments: Array.isArray(saved.comments) ? saved.comments : [],
  stops: normalizeStops(saved.stops, initialState.stops),
  activities: Array.isArray(saved.activities) ? saved.activities : [],
  stays: Array.isArray(saved.stays) ? saved.stays : [],
  transports: normalizeMovements(saved.transports),
  localMovements: normalizeMovements(saved.localMovements),
  reservations: Array.isArray(saved.reservations) ? saved.reservations : [],
  budgets: Array.isArray(saved.budgets) ? saved.budgets : [],
  prepTasks: Array.isArray(saved.prepTasks) ? saved.prepTasks : [],
  packingTasks: Array.isArray(saved.packingTasks) ? saved.packingTasks : [],
  documents: Array.isArray(saved.documents) ? saved.documents : [],
});

export const createEmptyTripState = (name) => {
  const today = new Date();
  return normalizeTripState({
    trip: {
      name,
      startDate: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
      totalDays: 1,
      budgetCurrency: 'BRL',
      travelers: [],
    },
    dayNotes: {},
    comments: [],
    stops: [],
    activities: [],
    stays: [],
    transports: [],
    localMovements: [],
    reservations: [],
    budgets: [],
    prepTasks: [],
    packingTasks: [],
    documents: [],
  });
};
