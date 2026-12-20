export const normalizeStops = (stops, fallback = []) => {
  if (!Array.isArray(stops)) return fallback;
  return stops.filter((stop) => stop !== null && typeof stop === 'object' && !Array.isArray(stop));
};

export const insertStopBeforeReturn = (stops, newStop) => {
  const currentStops = normalizeStops(stops);
  const lastStop = currentStops[currentStops.length - 1];
  if (lastStop?.type === 'flight') {
    return [...currentStops.slice(0, -1), newStop, lastStop];
  }
  return [...currentStops, newStop];
};
