const normalizePlace = (value) => String(value || '').trim().toLowerCase();

export const findStayForDestination = (destination, stays) =>
  stays.find((stay) => {
    const stayCity = normalizePlace(stay.city);
    if (!stayCity) return false;
    return [destination.city, destination.name].some((place) => normalizePlace(place) === stayCity);
  });

export const getDashboardStaySummaries = (destinationStops, stays, limit = 6) => {
  const destinations = Array.isArray(destinationStops) ? destinationStops : [];
  const records = Array.isArray(stays) ? stays : [];
  const matchedStayIds = new Set();
  const rows = [];

  for (const destination of destinations) {
    const stay = findStayForDestination(destination, records);
    if (stay) matchedStayIds.add(stay.id);
    rows.push({
      id: `stay-${destination.id}`,
      stay,
      destination,
    });
  }

  for (const stay of records) {
    if (!matchedStayIds.has(stay.id)) {
      rows.unshift({
        id: `stay-${stay.id}`,
        stay,
        destination: null,
      });
    }
  }

  return rows.slice(0, limit);
};

export const saveCollectionItem = (items, existingItem, values, id) => {
  const collection = Array.isArray(items) ? items : [];
  if (existingItem) {
    return collection.map((item) => item.id === id ? { ...item, ...values } : item);
  }
  return [...collection, { ...values, id }];
};

export const removeCollectionItem = (items, id) =>
  (Array.isArray(items) ? items : []).filter((item) => item.id !== id);
