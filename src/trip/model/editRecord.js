import { stableStringify } from '../../lib/format.js';
import { inferParentStopId } from '../../lib/stops.js';

const sameValue = (a, b) => a === b || stableStringify(a) === stableStringify(b);

// Um formulário aberto é um rascunho. Só os campos alterados pela pessoa
// devem substituir o registro atual, mesmo que o Realtime já tenha avançado.
export function mergeRecordEdit(original, draft, latest) {
  if (!latest) throw new Error('O registro foi removido. Copie suas alterações antes de fechar.');
  const changes = {};
  for (const [key, value] of Object.entries(draft)) {
    if (sameValue(value, original[key])) continue;
    if (!sameValue(latest[key], original[key]) && !sameValue(value, latest[key])) {
      throw new Error('Outra pessoa editou o mesmo campo. Copie suas alterações e reabra o registro para revisar.');
    }
    changes[key] = value;
  }
  return { ...latest, ...changes };
}

// A comparação deve usar as mesmas datas derivadas para etapas antigas na
// abertura e na confirmação. Datas calculadas não são campos editados.
export function stopFormValues(state, ranges, id) {
  const stop = state.stops.find((item) => item.id === id);
  if (!stop) return null;
  const range = ranges.find((item) => item.id === id);
  const values = { ...stop, startDate: range?.startDate, endDate: range?.endDate };
  if (stop.type === 'day-trip') values.parentStopId = inferParentStopId(values, ranges);
  return values;
}
