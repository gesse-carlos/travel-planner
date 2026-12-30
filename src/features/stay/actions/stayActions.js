import { getStopCheckout } from '../../../lib/stops.js';
import { dayDiff, fmtDate, stableStringify } from '../../../lib/format.js';

export const buildStayDateUpdate = (stay, stop) => {
  const checkOut = getStopCheckout(stop);
  return { ...stay, checkIn: stop.start, checkOut, nights: dayDiff(stop.start, checkOut) - 1 };
};

export const createStayActions = ({ confirm, getState, getTripId, setState, addNotice }) => ({
  updateStayDates: async (stay, stop) => {
    const snapshot = stableStringify(getState());
    const tripId = getTripId();
    const checkOut = getStopCheckout(stop);
    if (!await confirm({ title: 'Atualizar hospedagem', confirmLabel: 'Atualizar', message: `Atualizar check-in e check-out de ${stay.name} para ${fmtDate(stop.start)}–${fmtDate(checkOut)}?` })) return;
    if (getTripId() !== tripId || stableStringify(getState()) !== snapshot) return addNotice('Os dados mudaram. Revise a hospedagem antes de atualizar.');
    setState((current) => ({ ...current, stays: current.stays.map((item) => item.id === stay.id ? buildStayDateUpdate(item, stop) : item) }));
  },
});
