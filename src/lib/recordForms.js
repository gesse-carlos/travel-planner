export const reservationFormConfig = {
  title: 'Adicionar reserva',
  fields: [
    { name: 'name', label: 'Nome da reserva', required: true },
    { name: 'type', label: 'Tipo', type: 'select', options: ['Hospedagem', 'Passagem', 'Ingresso', 'Restaurante', 'Outro'] },
    { name: 'destination', label: 'Destino / atividade' },
    { name: 'date', label: 'Data', type: 'date' },
    { name: 'endDate', label: 'Data final', type: 'date' },
    { name: 'price', label: 'Valor', type: 'number', min: '0', step: '0.01' },
    { name: 'currency', label: 'Moeda', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
    { name: 'status', label: 'Status', type: 'select', options: ['A reservar', 'A decidir', 'Reservado'] },
    { name: 'link', label: 'Link / comprovante', type: 'url', wide: true },
    { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
  ],
};

export const documentFormConfig = {
  title: 'Adicionar documento ou nota',
  fields: [
    { name: 'name', label: 'Título', required: true },
    { name: 'type', label: 'Tipo', type: 'select', options: ['Passagem', 'Confirmação', 'Seguro', 'Contato de emergência', 'Nota', 'Outro'] },
    { name: 'related', label: 'Reserva ou destino relacionado' },
    { name: 'link', label: 'Link do arquivo ou documento', type: 'url', wide: true },
    { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
  ],
};

export const validateReservation = (values) => {
  if (values.date && values.endDate && values.endDate < values.date) return 'A data final deve ser igual ou posterior à data inicial.';
  if (values.price !== undefined && values.price !== '' && Number(values.price) < 0) return 'O valor da reserva não pode ser negativo.';
  return '';
};

export const validateDocument = (values) => {
  if (!values.name?.trim()) return 'Informe um título para o documento ou nota.';
  return '';
};
