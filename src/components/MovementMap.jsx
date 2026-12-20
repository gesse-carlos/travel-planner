import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getRoutePoints, isCoordinate, requestRouteService } from '../lib/routeService.js';

function getSavedRoute(movement, points) {
  const route = movement.walkingRoute;
  if (movement.mode !== 'A pé' || !route || points.some((point) => !point.coordinates)
    || route.pointKey !== JSON.stringify(points.map((point) => point.coordinates))
    || !Array.isArray(route.geometry) || route.geometry.length < 2 || !route.geometry.every(isCoordinate)
    || !Number.isFinite(route.distance) || route.distance < 0 || !Number.isFinite(route.duration) || route.duration < 0) return null;
  return route;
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

export default function MovementMap({ movement, token, onSaveRoute, enabled, onEnable, onEdit }) {
  const points = useMemo(() => getRoutePoints(movement), [movement.from, movement.to, movement.waypoints, movement.routePoints]);
  const [route, setRoute] = useState(() => getSavedRoute(movement, points));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const saveRef = useRef(onSaveRoute);
  saveRef.current = onSaveRoute;

  useEffect(() => {
    const savedRoute = getSavedRoute(movement, points);
    setRoute(savedRoute);
    setError('');
    setBusy(false);
    if (!enabled || savedRoute || movement.mode !== 'A pé' || points.some((point) => !point.coordinates)) return undefined;
    const controller = new AbortController();
    setBusy(true);
    const calculate = async () => {
      try {
        const result = await requestRouteService(token, { operation: 'walking', coordinates: points.map((point) => point.coordinates) }, controller.signal);
        const feature = result.features?.[0];
        const geometry = feature?.geometry?.coordinates;
        const summary = feature?.properties?.summary;
        if (feature?.geometry?.type !== 'LineString' || !Array.isArray(geometry) || geometry.length < 2 || !geometry.every(isCoordinate)
          || !Number.isFinite(summary?.distance) || summary.distance < 0 || !Number.isFinite(summary?.duration) || summary.duration < 0) {
          throw new Error('O serviço não retornou um percurso válido para estes pontos.');
        }
        if (controller.signal.aborted) return;
        const saved = { geometry, distance: summary.distance, duration: summary.duration, pointKey: JSON.stringify(points.map((point) => point.coordinates)) };
        setRoute(saved);
        saveRef.current(saved);
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure.message);
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    };
    calculate();
    return () => controller.abort();
  }, [enabled, movement.mode, movement.walkingRoute, points, token, retry]);
  return <section className="movement-map-panel" aria-label="Mapa do deslocamento">
    <h3>Mapa: {movement.name || `${movement.from} → ${movement.to}`}</h3>
    <p className="muted">Ao ativar o mapa, a área visualizada e seu IP são enviados ao OpenStreetMap. Ao buscar pontos ou calcular, endereços ou coordenadas são enviados ao openrouteservice. Não envie locais confidenciais.</p>
    {!enabled && <button className="button secondary" type="button" onClick={onEnable}>Ativar mapa e serviços externos</button>}
    {enabled && <>
      {points.some((point) => point.coordinates)
        ? <MapView points={points} geometry={route?.geometry} />
        : <div className="map-placeholder"><strong>Selecione os lugares no deslocamento</strong><p>Edite o deslocamento e escolha os resultados para visualizar o percurso.</p></div>}
      <ol className="route-point-list">{points.map((point, index) => <li key={`${index}-${point.label}`}>
        <span><strong>{point.label}</strong> · {point.coordinates ? 'Localizado' : 'Sem coordenadas'}</span>
      </li>)}</ol>
      {points.some((point) => !point.coordinates) && <button type="button" className="inline-action" onClick={onEdit}>Editar e selecionar lugares</button>}
      {movement.mode !== 'A pé'
        && <p className="muted">O cálculo automático está disponível apenas para deslocamentos marcados como “A pé”.</p>}
      {busy && <p role="status">Consultando serviço de rotas…</p>}
      {error && <><p role="alert">{error}</p><button type="button" className="inline-action" onClick={() => setRetry((value) => value + 1)}>Tentar calcular novamente</button></>}
      {route && <p>Estimativa openrouteservice: {(route.distance / 1000).toFixed(2)} km · {Math.round(route.duration / 60)} min, sem paradas. Confira as condições locais.</p>}
    </>}
  </section>;
}
