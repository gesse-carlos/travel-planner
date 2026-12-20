import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const isCoordinate = (value) => Array.isArray(value) && value.length === 2
  && value.every(Number.isFinite) && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90;

export function getRoutePoints(movement) {
  const labels = [movement.from, ...(movement.waypoints || []), movement.to];
  return labels.map((label, index) => {
    const stored = movement.routePoints?.[index];
    return { label, coordinates: stored?.label === label && isCoordinate(stored.coordinates) ? stored.coordinates : null };
  });
}

function getSavedRoute(movement, points) {
  const route = movement.walkingRoute;
  if (movement.mode !== 'A pé' || !route || points.some((point) => !point.coordinates)
    || route.pointKey !== JSON.stringify(points.map((point) => point.coordinates))
    || !Array.isArray(route.geometry) || route.geometry.length < 2 || !route.geometry.every(isCoordinate)
    || !Number.isFinite(route.distance) || route.distance < 0 || !Number.isFinite(route.duration) || route.duration < 0) return null;
  return route;
}

async function requestRouteService(token, body, signal) {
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

function MapView({ points, geometry }) {
  const container = useRef(null);
  const [tileError, setTileError] = useState(false);
  useEffect(() => {
    const map = L.map(container.current, { scrollWheelZoom: false });
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).on('tileerror', () => setTileError(true)).addTo(map);
    const latLngs = [];
    points.forEach((point, index) => {
      if (!point.coordinates) return;
      const location = [point.coordinates[1], point.coordinates[0]];
      latLngs.push(location);
      const tooltip = document.createElement('span');
      tooltip.textContent = point.label;
      L.marker(location, { icon: L.divIcon({ className: 'route-map-marker', html: String(index + 1), iconSize: [28, 28] }) }).addTo(map).bindTooltip(tooltip);
    });
    if (geometry) {
      const path = geometry.map(([lng, lat]) => [lat, lng]);
      L.polyline(path, { color: '#245941', weight: 5 }).addTo(map);
      latLngs.push(...path);
    }
    if (latLngs.length === 1) map.setView(latLngs[0], 14);
    else map.fitBounds(latLngs, { padding: [30, 30], maxZoom: 16 });
    return () => { tiles.off(); map.remove(); };
  }, [points, geometry]);
  return <><div className="route-map" ref={container} aria-label="Mapa do deslocamento selecionado" />
    {tileError && <p role="alert">Não foi possível carregar parte do mapa OpenStreetMap.</p>}</>;
}

export default function MovementMap({ movement, token, onUpdatePoints, onSaveRoute, enabled, onEnable }) {
  const points = useMemo(() => getRoutePoints(movement), [movement.from, movement.to, movement.waypoints, movement.routePoints]);
  const [search, setSearch] = useState(null);
  const [route, setRoute] = useState(() => getSavedRoute(movement, points));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => { request.current?.abort(); setSearch(null); setRoute(getSavedRoute(movement, points)); setError(''); setBusy(false); }, [points, movement.mode, movement.walkingRoute]);

  const run = async (body, onSuccess) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    try {
      const result = await requestRouteService(token, body, controller.signal);
      if (!controller.signal.aborted) onSuccess(result);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };
  const locate = (point, index) => {
    setSearch(null);
    const query = [point.label, movement.city, movement.country].filter(Boolean).join(', ');
    run({ operation: 'geocode', query }, (result) => {
      const choices = (result.features || []).filter((feature) => isCoordinate(feature.geometry?.coordinates) && feature.properties?.label);
      if (!choices.length) setError(`Nenhum resultado para o ponto ${index + 1}. Revise o endereço.`);
      else setSearch({ index, choices });
    });
  };
  const calculate = () => run({ operation: 'walking', coordinates: points.map((point) => point.coordinates) }, (result) => {
    const feature = result.features?.[0];
    const geometry = feature?.geometry?.coordinates;
    const summary = feature?.properties?.summary;
    if (feature?.geometry?.type !== 'LineString' || !Array.isArray(geometry) || geometry.length < 2 || !geometry.every(isCoordinate)
      || !Number.isFinite(summary?.distance) || summary.distance < 0 || !Number.isFinite(summary?.duration) || summary.duration < 0) {
      setError('O serviço não retornou um percurso válido para estes pontos.');
      return;
    }
    const saved = { geometry, distance: summary.distance, duration: summary.duration, pointKey: JSON.stringify(points.map((point) => point.coordinates)) };
    setRoute(saved);
    onSaveRoute(saved);
  });
  return <section className="movement-map-panel" aria-label="Mapa do deslocamento">
    <h3>Mapa: {movement.name || `${movement.from} → ${movement.to}`}</h3>
    <p className="muted">Ao ativar o mapa, a área visualizada e seu IP são enviados ao OpenStreetMap. Ao buscar pontos ou calcular, endereços ou coordenadas são enviados ao openrouteservice. Não envie locais confidenciais.</p>
    {!enabled && <button className="button secondary" type="button" onClick={onEnable}>Ativar mapa e serviços externos</button>}
    {enabled && <>
      {points.some((point) => point.coordinates)
        ? <MapView points={points} geometry={route?.geometry} />
        : <div className="map-placeholder"><strong>Localize os pontos para exibir o mapa</strong><p>Escolha o resultado correto para cada endereço; nenhuma linha reta será apresentada como rota.</p></div>}
      <ol className="route-point-list">{points.map((point, index) => <li key={`${index}-${point.label}`}>
        <span><strong>{point.label}</strong> · {point.coordinates ? 'Localizado' : 'Sem coordenadas'}</span>
        <button type="button" className="inline-action" disabled={busy} onClick={() => locate(point, index)}>{point.coordinates ? 'Alterar localização' : 'Localizar'}</button>
      </li>)}</ol>
      {search && <div className="route-search-results"><strong>Escolha o resultado para {points[search.index]?.label}</strong>
        {search.choices.map((choice, index) => <button type="button" className="inline-action" key={index} onClick={() => {
          setRoute(null);
          onUpdatePoints(points.map((point, position) => position === search.index ? { ...point, coordinates: choice.geometry.coordinates } : point));
          setSearch(null);
        }}>{choice.properties.label}</button>)}
      </div>}
      {movement.mode !== 'A pé'
        ? <p className="muted">O cálculo automático está disponível apenas para deslocamentos marcados como “A pé”.</p>
        : <button type="button" className="button secondary" disabled={busy || points.some((point) => !point.coordinates)} onClick={calculate}>Calcular percurso a pé</button>}
      {busy && <p role="status">Consultando serviço de rotas…</p>}
      {error && <p role="alert">{error}</p>}
      {route && <p>Estimativa openrouteservice: {(route.distance / 1000).toFixed(2)} km · {Math.round(route.duration / 60)} min, sem paradas. Confira as condições locais.</p>}
    </>}
  </section>;
}
