import { addDays } from '../../../lib/format.js';

const dateAtNoon = (date) => new Date(`${date}T12:00:00`);
const toDateString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const getMonthStartDate = (startDate, monthOffset = 0) => {
  const first = dateAtNoon(startDate);
  first.setDate(1);
  first.setMonth(first.getMonth() + monthOffset);
  return toDateString(first);
};

export const getMonthCalendar = (startDate, monthOffset = 0) => {
  const first = dateAtNoon(getMonthStartDate(startDate, monthOffset));
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12);
  const mondayOffset = (first.getDay() + 6) % 7;
  const rows = Array.from({ length: mondayOffset }, () => null);
  for (let day = 1; day <= last.getDate(); day += 1) {
    rows.push(`${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  }
  return {
    rows,
    label: new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(first),
    year: first.getFullYear(),
    month: first.getMonth(),
  };
};

export const getTripEndDate = (startDate, totalDays) => addDays(startDate, Math.max(0, Number(totalDays) - 1));
