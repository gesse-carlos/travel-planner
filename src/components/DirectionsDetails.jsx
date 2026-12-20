import React from 'react';
import Icon from './Icon.jsx';
import { getGoogleMapsUrl } from '../lib/googleMapsRoute.js';
import { currency, fmtDate } from '../lib/format.js';
import {
  buildGoogleMapsUrl,
  getMatchingMovementLegs,
  getMovementTotal,
} from '../lib/movements.js';

function DirectionsDetails({ movements = [], from = '', to = '', travelers = 1, onPlan, onEdit }) {
  const alternatives = getMatchingMovementLegs(movements, from, to);
  const mapsUrl = buildGoogleMapsUrl(from, to);
  return <details className="directions-details">
    <summary aria-label={from && to ? `Como chegar de ${from} a ${to}` : `Como chegar: ${to || from}`}>
      <Icon name="pin" size={15} /> Como chegar
    </summary>
    <div className="directions-content">
      {alternatives.length ? alternatives.map((movement) => (
        <article className="directions-option" key={movement.id}>
          <strong>{movement.isRouteSegment ? `${from} → ${to}` : `${movement.from} → ${movement.to}`}</strong>
          {movement.isRouteSegment && <span>{movement.mapsUrl
            ? 'Trecho de uma rota cadastrada; o link abre a rota completa.'
            : 'Trecho de uma rota cadastrada.'}</span>}
          {!movement.isRouteSegment && <><div className="directions-option-title">
            <strong>{movement.mode || 'Meio não informado'}</strong>
            {movement.preferred && <span className="badge good">Preferencial</span>}
          </div>
          <span>
            {movement.distance ? `${movement.distance} km informados` : 'Distância não informada'}
            {' · '}
            {movement.duration || 'Duração não informada'}
          </span>
          <span>
            {movement.pricePerPerson
              ? `${currency(movement.pricePerPerson, movement.currency)} por pessoa`
              : 'Custo individual não informado'}
            {' · '}
            {getMovementTotal(movement, travelers)
              ? `${currency(getMovementTotal(movement, travelers), movement.currency)} total`
              : 'Custo total não informado'}
          </span>
          {movement.boardingPoint && <span>Embarque: {movement.boardingPoint}</span>}
          {movement.arrivalPoint && <span>Desembarque: {movement.arrivalPoint}</span>}
          {movement.lines && <span>Linhas: {movement.lines}</span>}
          {movement.transfers && <span>Baldeações: {movement.transfers}</span>}
          {movement.walking && <span>A pé: {movement.walking}</span>}
          {movement.payment && <span>Pagamento: {movement.payment}</span>}
          {movement.instructions && <p className="directions-instructions">{movement.instructions}</p>}</>}
          {(movement.mapsUrl ? getGoogleMapsUrl(movement.mapsUrl) && movement.mapsUrl : mapsUrl)
            && <a href={movement.mapsUrl || mapsUrl} target="_blank" rel="noreferrer">Ver rota no Google Maps</a>}
          {movement.date && <small>{fmtDate(movement.date)}</small>}
          {onEdit && <button className="inline-action" type="button" aria-label={`Editar deslocamento ${movement.from} → ${movement.to}, ${movement.mode || 'meio não informado'}`} onClick={() => {
            const { isRouteSegment, ...storedMovement } = movement;
            onEdit(storedMovement);
          }}>
            Editar deslocamento
          </button>}
        </article>
      )) : <p className="muted">Nenhuma alternativa cadastrada. Distância, duração e custo não são estimados automaticamente.</p>}
      {mapsUrl && !alternatives.length && <a href={mapsUrl} target="_blank" rel="noreferrer">Pesquisar no Google Maps</a>}
      {onPlan && <button className="inline-action" type="button" onClick={onPlan}>
        {alternatives.length ? 'Adicionar alternativa' : 'Planejar deslocamento'}
      </button>}
    </div>
  </details>;
}

export default DirectionsDetails;
