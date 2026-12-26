// @vitest-environment node
import { expect, it } from 'vitest';
import { createTripModel, tripReducer } from './tripReducer.js';
import { canSend, saveStatus } from '../sync/tripSync.js';

const trip = { id: 'alpha', version: 1, state: { trip: { name: 'Alpha' } } };
const scope = { kind: 'shared', userId: 'ana', tripId: trip.id };
const initial = createTripModel(trip.state, scope, trip);
const apply = (model, type, fields = {}) => tripReducer(model, { type, scope: model.scope, ...fields });
const receive = (model, version, state) => apply(model, 'remoteReceived', { trip: { ...trip, version, state } });
const persist = (model) => apply(model, 'backupStored', { pending: model.pending });
const rename = (model, name) => apply(model, 'documentEdited', {
  update: (state) => ({ ...state, trip: { ...state.trip, name } }), writeId: name,
});
const startSave = (model) => apply(model, 'saveStarted', { request: { ...model.pending }, pending: model.pending });
const saving = startSave(persist(rename(initial, 'Primeira')));
const request = saving.inFlight;
const result = { ...trip, version: 2, state: request.state, conflict: false };

it('AC-CLOUD-04: resposta antes do eco confirma só a revisão enviada e exige persistir a nova base', () => {
  const queued = persist(rename(saving, 'Segunda'));
  const completed = apply(queued, 'saveFinished', { request, result });
  expect(completed).toMatchObject({ confirmedRevision: 1, revision: 2, inFlight: null, pending: { baseVersion: 2 } });
  expect(canSend(completed)).toBe(false);
  const next = persist(completed);
  expect(canSend(next)).toBe(true);
  expect(receive(next, 2, result.state)).toBe(next);
  expect(next.state.trip.name).toBe('Segunda');
  const sendingNext = startSave(next);
  expect(apply(sendingNext, 'saveFinished', { request, result })).toBe(sendingNext);
});

it('AC-CLOUD-04: o eco e o erro de rede em qualquer ordem preservam a confirmação e a próxima revisão', () => {
  const queued = persist(rename(saving, 'Segunda'));
  const fail = (model) => apply(model, 'saveFinished', { request, error: new Error('Sem resposta') });
  const echo = (model) => receive(model, 2, request.state);
  for (const final of [fail(echo(queued)), echo(fail(queued))]) {
    expect(final).toMatchObject({ confirmedRevision: 1, revision: 2, failed: null, pending: { baseVersion: 2 } });
    expect(canSend(persist(final))).toBe(true);
  }
});

it('AC-CLOUD-02: conflito na RPC protege a edição contra atualizações e confirmações fora de ordem', () => {
  const conflict = apply(saving, 'saveFinished', { request, result: { ...trip, version: 3, conflict: true } });
  const draft = rename(conflict, 'Rascunho');
  const newer = receive(draft, 4, trip.state);
  expect(newer.remote.version).toBe(4);
  expect(newer.state.trip.name).toBe('Rascunho');
  expect(newer.pending.baseVersion).toBe(1);
  expect(canSend(persist(newer))).toBe(false);
  expect(saveStatus(newer)).toBe('Conflito de edição');
  expect(receive(newer, 2, result.state)).toBe(newer);
  expect(apply(newer, 'conflictDiscarded', { revision: draft.revision, remote: conflict.remote })).toBe(newer);
});

it('AC-CLOUD-02: retornar à viagem anterior não revalida ações do primeiro acesso', () => {
  const reopened = apply(saving, 'sharedOpened', { scope: { ...scope }, trip, pending: null });
  expect(apply(reopened, 'remoteReceived', { scope, trip: result })).toBe(reopened);
  expect(apply(reopened, 'saveFinished', { scope, request, result })).toBe(reopened);
  expect(apply(reopened, 'documentEdited', { scope, update: () => result.state })).toBe(reopened);
});

it('AC-CLOUD-02: confirmação do ícone avança a base da próxima edição sem regredir uma atualização posterior', () => {
  const iconSaved = (model) => apply(model, 'iconSaved', {
    expectedVersion: 1, trip: { ...trip, version: 2, icon_path: 'alpha/foto.jpg' },
  });
  expect(rename(iconSaved(initial), 'Atualizada').pending.baseVersion).toBe(2);
  const remote = receive(initial, 3, { trip: { name: 'Remota' } });
  expect(iconSaved(remote)).toBe(remote);
});
