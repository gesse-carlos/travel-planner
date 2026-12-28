import { getCountryCode } from '../../../data/countries.js';

const routeTypeOptions = ['Voo nacional / internacional', 'Trem entre cidades / países', 'Ônibus intermunicipal / internacional', 'Outro'];
const transportModeOptions = ['Avião', 'Trem', 'Ônibus', 'Carro', 'Barco', 'Táxi / aplicativo', 'A pé', 'Outro'];
const movementModeOptions = ['A pé', 'Metrô', 'Ônibus', 'Trem', 'Avião', 'Carro', 'Táxi / aplicativo', 'Bicicleta', 'Outro'];
const statusOptions = ['Não confirmado', 'A confirmar', 'Confirmado'];

export const createTransportFormConfigs = ({ state, europeanLocations }) => ({
  transport: {
    title: 'Adicionar trecho de transporte',
    fields: [
      { name: 'from', label: 'Origem', required: true }, { name: 'to', label: 'Destino', required: true },
      { name: 'departurePointType', label: 'Tipo do ponto de embarque', type: 'select', options: ['Aeroporto', 'Estação ferroviária', 'Outro'] },
      { name: 'departurePoint', label: 'Aeroporto / estação de embarque' },
      { name: 'arrivalPointType', label: 'Tipo do ponto de desembarque', type: 'select', options: ['Aeroporto', 'Estação ferroviária', 'Outro'] },
      { name: 'arrivalPoint', label: 'Aeroporto / estação de desembarque' },
      { name: 'city', label: 'Cidade de chegada / partida' }, { name: 'country', label: 'País' },
      { name: 'date', label: 'Data', type: 'date' }, { name: 'time', label: 'Horário' },
      { name: 'routeType', label: 'Tipo de trecho', type: 'select', options: routeTypeOptions },
      { name: 'mode', label: 'Meio de transporte', type: 'select', options: transportModeOptions },
      { name: 'status', label: 'Status', type: 'select', options: statusOptions }, { name: 'distance', label: 'Distância (km, se conhecida)', type: 'number', min: '0', step: '0.1' },
      { name: 'duration', label: 'Duração (se conhecida)', placeholder: 'Ex.: 2h 30min' }, { name: 'pricePerPerson', label: 'Valor por pessoa', type: 'number', min: '0', step: '0.01' }, { name: 'price', label: 'Valor total (se conhecido)', type: 'number', min: '0', step: '0.01' }, { name: 'currency', label: 'Moeda', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
      { name: 'exchangeRate', label: 'Taxa manual para BRL', type: 'number', min: '0', step: '0.0001', placeholder: 'Opcional' },
      { name: 'budgetAmountBrl', label: 'Equivalente total já convertido em reais para o orçamento', type: 'number', min: '0', step: '0.01', visible: (values) => values.currency && values.currency !== 'BRL' && values.includeInBudget },
      { name: 'includeInBudget', label: 'Incluir custo no orçamento geral', type: 'checkbox' }, { name: 'linkedBudgetId', label: 'Vincular a custo já cadastrado', type: 'select', options: [] },
      { name: 'link', label: 'Link ou reserva', type: 'url', wide: true }, { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
    ],
  },

  localMovement: {
    title: 'Adicionar deslocamento local',
    fields: [
      { name: 'category', label: 'Tipo de deslocamento', type: 'select', options: ['Aeroporto → hospedagem', 'Estação → hospedagem', 'Hospedagem → atividade', 'Atividade → atividade', 'Atividade → hospedagem', 'Hospedagem → aeroporto', 'Hospedagem → estação', 'Personalizado'] },
      { name: 'country', label: 'País', type: 'select', options: (values, locations = europeanLocations) => {
        const names = [...locations.countries.map((country) => country.name), ...[...state.stops, ...state.stays, ...state.activities, ...state.localMovements].map((item) => item.country).filter(Boolean)];
        return [...new Set(names)].map((name) => ({ value: name, label: name }));
      } },
      { name: 'city', label: 'Cidade', type: 'select', options: (values, locations = europeanLocations) => {
        const code = getCountryCode(values.country);
        const registered = [...state.stops, ...state.stays, ...state.activities, ...state.localMovements]
          .filter((item) => item.country && (getCountryCode(item.country) || item.country) === (code || values.country))
          .map((item) => item.city).filter(Boolean);
        return [...new Set([...(locations.cities[code] || []), ...registered])].map((city) => ({ value: city, label: city }));
      } },
      { name: 'mapsUrl', label: 'Link da rota no Google Maps', type: 'url', wide: true, placeholder: 'Cole o link compartilhado da rota' },
      { name: 'from', label: 'Origem / endereço', required: true }, { name: 'to', label: 'Destino / endereço', required: true },
      { name: 'date', label: 'Data', type: 'date' },
      { name: 'mode', label: 'Modalidade', type: 'select', options: movementModeOptions },
      { name: 'boardingPoint', label: 'Ponto de embarque', visible: (values) => ['Metrô', 'Ônibus', 'Trem', 'Avião', 'Outro'].includes(values.mode) },
      { name: 'arrivalPoint', label: 'Ponto de desembarque', visible: (values) => ['Metrô', 'Ônibus', 'Trem', 'Avião', 'Outro'].includes(values.mode) },
      { name: 'lines', label: 'Linhas de metrô / trem / ônibus', visible: (values) => ['Metrô', 'Ônibus', 'Trem', 'Outro'].includes(values.mode) },
      { name: 'transfers', label: 'Baldeações', visible: (values) => ['Metrô', 'Ônibus', 'Trem', 'Avião', 'Outro'].includes(values.mode) },
      { name: 'walking', label: 'Trechos a pé', visible: (values) => ['Metrô', 'Ônibus', 'Trem', 'Avião', 'Outro'].includes(values.mode) },
      { name: 'distance', label: 'Distância (km informados)', type: 'number', min: '0', step: '0.1' },
      { name: 'duration', label: 'Duração informada', placeholder: 'Ex.: 25 min' },
      { name: 'pricePerPerson', label: 'Custo por pessoa', type: 'number', min: '0', step: '0.01' },
      { name: 'priceTotal', label: 'Custo total (ou calculado para viajantes)', type: 'number', min: '0', step: '0.01' },
      { name: 'currency', label: 'Moeda local', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
      { name: 'exchangeRate', label: 'Taxa manual para BRL', type: 'number', min: '0', step: '0.0001', placeholder: 'Opcional' },
      { name: 'budgetAmountBrl', label: 'Equivalente total já convertido em reais para o orçamento', type: 'number', min: '0', step: '0.01', visible: (values) => values.currency && values.currency !== 'BRL' && values.includeInBudget },
      { name: 'payment', label: 'Formas de pagamento' },
      { name: 'includeInBudget', label: 'Incluir custo no orçamento geral', type: 'checkbox' },
      { name: 'linkedBudgetId', label: 'Vincular a custo já cadastrado', type: 'select', options: [] },
      { name: 'status', label: 'Status', type: 'select', options: statusOptions },
      { name: 'instructions', label: 'Instruções detalhadas', type: 'textarea', wide: true },
      { name: 'link', label: 'Link externo / reserva', type: 'url', wide: true },
      { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
    ],
  },
});
