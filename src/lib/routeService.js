export const isCoordinate = (value) => Array.isArray(value) && value.length === 2
  && value.every(Number.isFinite) && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90;

export function getRoutePoints(movement) {
  const labels = [movement.from || '', ...(movement.waypoints || []), movement.to || ''];
  return labels.map((label, index) => {
    const stored = movement.routePoints?.[index];
    return { label, coordinates: stored?.label === label && isCoordinate(stored.coordinates) ? stored.coordinates : null };
  });
}

export async function requestRouteService(token, body, signal) {
  if (!token) throw new Error('Entre na conta para localizar pontos e calcular rotas.');
  const response = await fetch('/api/route-service', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
    signal,
  });
  let result;
  try { result = await response.json(); } catch { throw new Error('Serviço de rotas indisponível ou não configurado.'); }
  if (!response.ok) throw new Error(result.error || 'Não foi possível consultar o serviço de rotas.');
  return result;
}
