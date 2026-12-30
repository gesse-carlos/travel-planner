export const createStayFormConfig = ({ europeanLocations }) => ({
  title: 'Adicionar hospedagem',
  fields: [
    { name: 'name', label: 'Nome da hospedagem', required: true },
    { name: 'country', label: 'País', type: 'select', required: true, options: () => europeanLocations.countries.map((country) => ({ value: country.code, label: country.name })) },
    { name: 'city', label: 'Cidade', type: 'select', required: true, options: (values) => (europeanLocations.cities[values.country] || []).map((city) => ({ value: city, label: city })) },
    { name: 'address', label: 'Endereço', wide: true },
    { name: 'checkIn', label: 'Check-in', type: 'date' }, { name: 'checkOut', label: 'Check-out', type: 'date' }, { name: 'nights', label: 'Diárias', type: 'number', min: '1' },
    { name: 'price', label: 'Valor total', type: 'number', min: '0', step: '0.01' }, { name: 'currency', label: 'Moeda', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
    { name: 'status', label: 'Status', type: 'select', options: ['A reservar', 'A decidir', 'Reservado'] }, { name: 'link', label: 'Link', type: 'url', wide: true }, { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
  ],
});
