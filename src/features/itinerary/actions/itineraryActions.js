export const moveActivity = (activities, id, direction, visibleActivities) => {
  const orderedIds = visibleActivities.map((item) => item.id);
  const index = orderedIds.indexOf(id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= orderedIds.length) return activities;
  [orderedIds[index], orderedIds[target]] = [orderedIds[target], orderedIds[index]];
  const orderById = new Map(orderedIds.map((activityId, position) => [activityId, position]));
  return activities.map((item) => orderById.has(item.id) ? { ...item, order: orderById.get(item.id) } : item);
};
