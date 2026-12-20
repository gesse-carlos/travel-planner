export const fmtDate = (date, options = { day: '2-digit', month: 'short' }) => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('pt-BR', options).format(new Date(`${date}T12:00:00`)).replace('.', '');
};
export const addDays = (date, count) => {
  const result = new Date(`${date}T12:00:00`);
  result.setDate(result.getDate() + count);
  return `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, '0')}-${String(result.getDate()).padStart(2, '0')}`;
};
export const dayDiff = (first, last) => Math.round((new Date(`${last}T12:00:00`) - new Date(`${first}T12:00:00`)) / 86400000) + 1;
export const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
};
export const currency = (amount, code = 'BRL') => {
  if (amount === '' || amount == null || Number.isNaN(Number(amount))) return '—';
  try { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: code }).format(Number(amount)); }
  catch { return `${code} ${Number(amount).toLocaleString('pt-BR')}`; }
};
export const newId = () => `item-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
