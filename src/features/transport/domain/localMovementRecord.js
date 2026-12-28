import { locationsMatch } from './movementRules.js';

export const prepareLocalMovement = ({ values, existing = [], id }) => {
  const existingMovement = existing.find((movement) => movement.id === id);
  const existingRouteKey = existingMovement?.routeKey || existingMovement?.id;
  const routeEndpointsChanged = existingMovement
    && (!locationsMatch(existingMovement.from, values.from) || !locationsMatch(existingMovement.to, values.to));
  const matchingGroup = existing.filter((movement) =>
    (movement.routeKey || movement.id) === (values.routeKey || existingRouteKey)
    && locationsMatch(movement.from, values.from)
    && locationsMatch(movement.to, values.to),
  );
  const routeKey = routeEndpointsChanged || (values.routeKey && !matchingGroup.length)
    ? id
    : values.routeKey || existingRouteKey || id;

  return {
    ...values,
    name: values.name?.trim() || `${values.from} → ${values.to}`,
    routeKey,
    preferred: routeEndpointsChanged
      ? true
      : existingMovement
        ? Boolean(existingMovement.preferred)
        : (values.preferred ?? !matchingGroup.length),
    priceTotal: values.priceTotal,
  };
};

export const restorePreferredMovement = (movements, removed) => {
  if (!removed?.preferred) return movements;
  const routeKey = removed.routeKey || removed.id;
  const alternatives = movements.filter((item) => (item.routeKey || item.id) === routeKey);
  if (!alternatives.length || alternatives.some((item) => item.preferred)) return movements;
  return movements.map((item) => item.id === alternatives[0].id ? { ...item, preferred: true } : item);
};
