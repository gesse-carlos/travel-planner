export const fmtDate = (date, options = { day: '2-digit', month: 'short' }) => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('pt-BR', options).format(new Date(`${date}T12:00:00`)).replace('.', '');
};
export const addDays = (date, count) => {
  const [year, month, day] = date.split('-').map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + count));
  return `${result.getUTCFullYear()}-${String(result.getUTCMonth() + 1).padStart(2, '0')}-${String(result.getUTCDate()).padStart(2, '0')}`;
};
export const dayOffset = (first, last) => {
  const [firstYear, firstMonth, firstDay] = first.split('-').map(Number);
  const [lastYear, lastMonth, lastDay] = last.split('-').map(Number);
  return (Date.UTC(lastYear, lastMonth - 1, lastDay) - Date.UTC(firstYear, firstMonth - 1, firstDay)) / 86400000;
};
export const dayDiff = (first, last) => dayOffset(first, last) + 1;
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
