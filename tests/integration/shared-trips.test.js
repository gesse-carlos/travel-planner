import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createClient } from '@supabase/supabase-js';

const apiUrl = process.env.SUPABASE_TEST_URL;
const publishableKey = process.env.SUPABASE_TEST_ANON_KEY;

if (!apiUrl || !publishableKey) {
  throw new Error('Defina SUPABASE_TEST_URL e SUPABASE_TEST_ANON_KEY a partir do Supabase local antes de executar a integração.');
}

const endpoint = new URL(apiUrl);
if (endpoint.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname)) {
  throw new Error('Integração bloqueada: SUPABASE_TEST_URL deve usar http://localhost, http://127.0.0.1 ou http://[::1]. Nenhum endpoint remoto é aceito.');
}

const createTestUser = async (label) => {
  const client = createClient(apiUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { data, error } = await client.auth.signUp({
    email: `${label}-${randomUUID()}@example.test`,
    password: `Local-${randomUUID()}-only`,
  });
  assert.ifError(error);
  assert.ok(data.session, 'Supabase local deve criar sessão de teste; confirme que auth.email.enable_confirmations está desativado.');
  return { client, email: data.user.email };
};

const makeState = (name) => ({ trip: { name }, activities: [] });

const createTrip = async (client, name = 'Viagem de teste') => {
  const { data, error } = await client.rpc('create_shared_trip', {
    p_name: name,
    p_state: makeState(name),
  });
  assert.ifError(error);
  return data;
};

test('AC-VIAJANTES-01: lista apenas membros autorizados, incluindo proprietário e perfil ausente', async () => {
  const owner = await createTestUser('participants-owner');
  const member = await createTestUser('participants-member');
  const outsider = await createTestUser('participants-outsider');
  const { data: { user: ownerUser } } = await owner.client.auth.getUser();
  const { data: { user: memberUser } } = await member.client.auth.getUser();
  const trip = await createTrip(owner.client);
  const { data: invite, error: inviteError } = await owner.client.rpc('create_trip_invite', { p_trip_id: trip.id, p_email: member.email });
  assert.ifError(inviteError);
  const { error: acceptError } = await member.client.rpc('accept_trip_invite', { p_token: invite.token });
  assert.ifError(acceptError);
  const { error: nameError } = await member.client.auth.updateUser({ data: { display_name: 'Pessoa convidada' } });
  assert.ifError(nameError);
  const { error: pendingError } = await owner.client.rpc('create_trip_invite', { p_trip_id: trip.id, p_email: `pending-${randomUUID()}@example.test` });
  assert.ifError(pendingError);
  const { error: profileError } = await owner.client.from('user_profiles').upsert({ user_id: ownerUser.id, icon: 'heart', display_name: 'Proprietária' });
  assert.ifError(profileError);
  for (const client of [owner.client, member.client]) {
    const { data, error } = await client.rpc('get_trip_participants', { p_trip_id: trip.id });
    assert.ifError(error);
    assert.equal(data.length, 2);
    assert.deepEqual(data.map((row) => row.user_id), [ownerUser.id, memberUser.id]);
    assert.equal(data[0].icon, 'heart');
    assert.equal(data[1].icon, null);
    assert.equal(data[0].display_name, 'Proprietária');
    assert.equal(data[1].display_name, 'Pessoa convidada');
    assert.deepEqual(Object.keys(data[0]).sort(), ['display_name', 'icon', 'photo_path', 'user_id']);
  }
  const { data: denied, error: deniedError } = await outsider.client.rpc('get_trip_participants', { p_trip_id: trip.id });
  assert.ok(deniedError);
  assert.equal(denied, null);
  const anonymous = createClient(apiUrl, publishableKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { error: anonymousError } = await anonymous.rpc('get_trip_participants', { p_trip_id: trip.id });
  assert.ok(anonymousError);
});

test('AC-NOME-01: nome próprio persiste, preenche histórico identificado e respeita RLS', async () => {
  const owner = await createTestUser('name-owner');
  const outsider = await createTestUser('name-outsider');
  const { data: { user } } = await owner.client.auth.getUser();
  const trip = await createTrip(owner.client);
  const save = (version) => owner.client.rpc('save_shared_trip', {
    p_trip_id: trip.id, p_expected_version: version, p_state: makeState(`Edição ${version}`),
  });
  const history = () => owner.client.from('trip_change_history')
    .select('version,author_id,author_name').eq('trip_id', trip.id).order('version');

  assert.ifError((await save(1)).error);
  let result = await history();
  assert.ifError(result.error);
  assert.deepEqual(result.data.map((entry) => entry.author_name), ['Usuário sem nome']);
  assert.ok((await outsider.client.from('user_profiles').upsert({ user_id: user.id, display_name: 'Falso' })).error);
  assert.ifError((await owner.client.from('user_profiles').upsert({ user_id: user.id, icon: 'heart', display_name: 'Marina' })).error);
  result = await history();
  assert.ifError(result.error);
  assert.equal(result.data[0].author_id, user.id);
  assert.equal(result.data[0].author_name, 'Marina');
  assert.ifError((await save(2)).error);
  assert.ifError((await owner.client.from('user_profiles').update({ display_name: 'Outra' }).eq('user_id', user.id)).error);
  assert.ifError((await save(3)).error);
  result = await history();
  assert.ifError(result.error);
  assert.deepEqual(result.data.map((entry) => entry.author_name), ['Marina', 'Marina', 'Outra']);
  const profile = await owner.client.from('user_profiles').select('display_name,icon').eq('user_id', user.id).single();
  assert.ifError(profile.error);
  assert.deepEqual(profile.data, { display_name: 'Outra', icon: 'heart' });
  const hidden = await outsider.client.from('user_profiles').select('display_name').eq('user_id', user.id);
  assert.ifError(hidden.error);
  assert.deepEqual(hidden.data, []);
  const attempted = await outsider.client.from('user_profiles').update({ display_name: 'Falso' }).eq('user_id', user.id).select();
  assert.ifError(attempted.error);
  assert.deepEqual(attempted.data, []);
  assert.ok((await owner.client.from('user_profiles').update({ display_name: '   ' }).eq('user_id', user.id)).error);
  assert.ifError((await owner.client.from('user_profiles').update({ display_name: null }).eq('user_id', user.id)).error);
  assert.ifError((await save(4)).error);
  result = await history();
  assert.ifError(result.error);
  assert.equal(result.data[3].author_name, 'Usuário sem nome');
});

test('AC-ICONES-01, AC-ICONES-02: perfis pertencem à conta, são visíveis a membros e ícones de viagem são compartilhados', async () => {
  const owner = await createTestUser('icon-owner');
  const member = await createTestUser('icon-member');
  const outsider = await createTestUser('icon-outsider');
  const { data: { user: ownerUser }, error: ownerUserError } = await owner.client.auth.getUser();
  assert.ifError(ownerUserError);
  const trip = await createTrip(owner.client);
  const { data: invite, error: inviteError } = await owner.client.rpc('create_trip_invite', { p_trip_id: trip.id, p_email: member.email });
  assert.ifError(inviteError);
  const { error: acceptError } = await member.client.rpc('accept_trip_invite', { p_token: invite.token });
  assert.ifError(acceptError);
  const { error: profileError } = await owner.client.from('user_profiles').upsert({ user_id: ownerUser.id, icon: 'heart' });
  assert.ifError(profileError);
  const { data: visible, error: visibleError } = await member.client.from('user_profiles').select('user_id, icon').eq('user_id', ownerUser.id);
  assert.ifError(visibleError);
  assert.deepEqual(visible, [{ user_id: ownerUser.id, icon: 'heart' }]);
  const { data: hidden, error: hiddenError } = await outsider.client.from('user_profiles').select('user_id').eq('user_id', ownerUser.id);
  assert.ifError(hiddenError);
  assert.deepEqual(hidden, []);
  const { error: spoofError } = await outsider.client.from('user_profiles').upsert({ user_id: ownerUser.id, icon: 'pin' });
  assert.ok(spoofError);
  const { error: invalidError } = await owner.client.from('user_profiles').upsert({ user_id: ownerUser.id, icon: 'invalid' });
  assert.ok(invalidError);
  const { error: saveError } = await owner.client.rpc('save_shared_trip', {
    p_trip_id: trip.id, p_expected_version: trip.version, p_state: { trip: { name: trip.name, icon: 'train' } },
  });
  assert.ifError(saveError);
  const { data: shared, error: sharedError } = await member.client.from('trips').select('state').eq('id', trip.id).single();
  assert.ifError(sharedError);
  assert.equal(shared.state.trip.icon, 'train');
});

test('AC-ICONES-02, AC-ICONES-03, AC-VISAO-02: ícone privado sincroniza a membros e somente proprietário pode trocar ou remover', async () => {
  const owner = await createTestUser('trip-icon-owner');
  const member = await createTestUser('trip-icon-member');
  const outsider = await createTestUser('trip-icon-outsider');
  const trip = await createTrip(owner.client);
  const { data: invite, error: inviteError } = await owner.client.rpc('create_trip_invite', { p_trip_id: trip.id, p_email: member.email });
  assert.ifError(inviteError);
  const { error: acceptError } = await member.client.rpc('accept_trip_invite', { p_token: invite.token });
  assert.ifError(acceptError);

  const ownerBucket = owner.client.storage.from('trip-icons');
  const memberBucket = member.client.storage.from('trip-icons');
  const outsiderBucket = outsider.client.storage.from('trip-icons');
  const firstPath = `${trip.id}/${randomUUID()}.png`;
  const secondPath = `${trip.id}/${randomUUID()}.webp`;
  const image = Buffer.from('local test image');
  const options = { contentType: 'image/png', upsert: false };

  const { error: firstUploadError } = await ownerBucket.upload(firstPath, image, options);
  assert.ifError(firstUploadError);
  assert.ok((await memberBucket.upload(`${trip.id}/${randomUUID()}.png`, image, options)).error);
  assert.ok((await outsiderBucket.createSignedUrl(firstPath, 60)).error);
  assert.ifError((await memberBucket.createSignedUrl(firstPath, 60)).error);
  assert.ok((await ownerBucket.upload(`${trip.id}/${randomUUID()}.gif`, image, { contentType: 'image/gif' })).error);
  assert.ok((await ownerBucket.upload(`${trip.id}/${randomUUID()}.png`, Buffer.alloc(2097153), options)).error);

  assert.ok((await member.client.rpc('set_shared_trip_icon', {
    p_trip_id: trip.id, p_expected_version: 1, p_icon_path: firstPath,
  })).error);
  const { data: firstSave, error: firstSaveError } = await owner.client.rpc('set_shared_trip_icon', {
    p_trip_id: trip.id, p_expected_version: 1, p_icon_path: firstPath,
  });
  assert.ifError(firstSaveError);
  assert.equal(firstSave.version, 2);
  const { error: activeRemovalError } = await ownerBucket.remove([firstPath]);
  assert.ifError(activeRemovalError);
  const { data: stillActive, error: activeDownloadError } = await ownerBucket.download(firstPath);
  assert.ifError(activeDownloadError);
  assert.ok(stillActive, 'arquivo vinculado continua disponível após tentativa de remoção');

  const { error: secondUploadError } = await ownerBucket.upload(secondPath, image, { contentType: 'image/webp', upsert: false });
  assert.ifError(secondUploadError);
  const { data: secondSave, error: secondSaveError } = await owner.client.rpc('set_shared_trip_icon', {
    p_trip_id: trip.id, p_expected_version: 2, p_icon_path: secondPath,
  });
  assert.ifError(secondSaveError);
  assert.equal(secondSave.icon_path, secondPath);
  assert.ifError((await ownerBucket.remove([firstPath])).error);

  const { data: visibleTrip, error: visibleTripError } = await member.client.from('trips').select('icon_path').eq('id', trip.id).single();
  assert.ifError(visibleTripError);
  assert.equal(visibleTrip.icon_path, secondPath);
  const { error: clearError } = await owner.client.rpc('set_shared_trip_icon', {
    p_trip_id: trip.id, p_expected_version: 3, p_icon_path: null,
  });
  assert.ifError(clearError);
  assert.ifError((await ownerBucket.remove([secondPath])).error);
});

test('AC-BD-01, AC-GESTAO-03: cria viagem, associa proprietário e aplica RLS a leituras', async () => {
  const owner = await createTestUser('owner');
  const outsider = await createTestUser('outsider');
  const trip = await createTrip(owner.client, '  Teste local  ');

  assert.equal(trip.name, 'Teste local');
  assert.equal(trip.version, 1);

  const { data: ownerTrips, error: ownerError } = await owner.client
    .from('trips').select('id, name, version').eq('id', trip.id);
  assert.ifError(ownerError);
  assert.equal(ownerTrips.length, 1);

  const { data: members, error: memberError } = await owner.client
    .from('trip_members').select('role').eq('trip_id', trip.id);
  assert.ifError(memberError);
  assert.deepEqual(members, [{ role: 'owner' }]);

  const { data: hiddenTrips, error: outsiderError } = await outsider.client
    .from('trips').select('id').eq('id', trip.id);
  assert.ifError(outsiderError);
  assert.deepEqual(hiddenTrips, []);
});

test('AC-BD-02: grava com controle otimista de versão e retorna conflito sem sobrescrever', async () => {
  const owner = await createTestUser('version-owner');
  const trip = await createTrip(owner.client);

  const { data: saved, error: saveError } = await owner.client.rpc('save_shared_trip', {
    p_trip_id: trip.id,
    p_expected_version: 1,
    p_state: makeState('Primeira edição'),
  });
  assert.ifError(saveError);
  assert.equal(saved.conflict, false);
  assert.equal(saved.version, 2);

  const { data: conflict, error: conflictError } = await owner.client.rpc('save_shared_trip', {
    p_trip_id: trip.id,
    p_expected_version: 1,
    p_state: makeState('Edição obsoleta'),
  });
  assert.ifError(conflictError);
  assert.equal(conflict.conflict, true);
  assert.equal(conflict.version, 2);
  assert.equal(conflict.state.trip.name, 'Primeira edição');

  const { error: directWriteError } = await owner.client
    .from('trips').update({ state: makeState('Escrita direta') }).eq('id', trip.id);
  assert.ok(directWriteError, 'gravações diretas em trips devem ser revogadas');
});

test('AC-BD-03, AC-GESTAO-03: limita convites ao proprietário e exige email correspondente e token de uso único', async () => {
  const owner = await createTestUser('invite-owner');
  const trip = await createTrip(owner.client);
  const invitedEmail = `member-${randomUUID()}@example.test`;
  const { data: invitation, error: inviteError } = await owner.client.rpc('create_trip_invite', {
    p_trip_id: trip.id,
    p_email: invitedEmail,
  });
  assert.ifError(inviteError);
  assert.equal(invitation.email, invitedEmail);

  const member = await createClient(apiUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { data: memberAuth, error: memberSignUpError } = await member.auth.signUp({
    email: invitedEmail,
    password: `Local-${randomUUID()}-only`,
  });
  assert.ifError(memberSignUpError);
  assert.ok(memberAuth.session);

  const wrongAccount = await createTestUser('wrong-email');
  const { error: wrongEmailError } = await wrongAccount.client.rpc('accept_trip_invite', {
    p_token: invitation.token,
  });
  assert.ok(wrongEmailError, 'o convite não pode ser aceito por uma conta com outro email');

  const { error: nonOwnerInviteError } = await member.rpc('create_trip_invite', {
    p_trip_id: trip.id,
    p_email: `another-${randomUUID()}@example.test`,
  });
  assert.ok(nonOwnerInviteError, 'membros não proprietários não podem convidar');

  const { data: accepted, error: acceptError } = await member.rpc('accept_trip_invite', {
    p_token: invitation.token,
  });
  assert.ifError(acceptError);
  assert.equal(accepted.id, trip.id);

  const { data: visibleTrips, error: visibleError } = await member
    .from('trips').select('id').eq('id', trip.id);
  assert.ifError(visibleError);
  assert.equal(visibleTrips.length, 1);

  const { error: reusedTokenError } = await member.rpc('accept_trip_invite', {
    p_token: invitation.token,
  });
  assert.ok(reusedTokenError, 'um convite aceito não pode ser usado novamente');
});

test('AC-BD-04: rejeita nomes, estados e emails de convite inválidos', async () => {
  const owner = await createTestUser('validation-owner');

  const { error: blankNameError } = await owner.client.rpc('create_shared_trip', {
    p_name: '   ',
    p_state: makeState('Sem nome'),
  });
  assert.ok(blankNameError);

  const { error: nonObjectStateError } = await owner.client.rpc('create_shared_trip', {
    p_name: 'Estado inválido',
    p_state: ['not', 'an', 'object'],
  });
  assert.ok(nonObjectStateError);

  const trip = await createTrip(owner.client);
  const { error: invalidEmailError } = await owner.client.rpc('create_trip_invite', {
    p_trip_id: trip.id,
    p_email: 'not-an-email',
  });
  assert.ok(invalidEmailError);
});

test('AC-GESTAO-02: keeps each trip state isolated when switching between saved trips', async () => {
  const owner = await createTestUser('switch-owner');
  const firstTrip = await createTrip(owner.client, 'Primeira viagem');
  const secondTrip = await createTrip(owner.client, 'Segunda viagem');

  const { data: firstSaved, error: firstError } = await owner.client.rpc('save_shared_trip', {
    p_trip_id: firstTrip.id,
    p_expected_version: 1,
    p_state: makeState('Estado da primeira viagem'),
  });

  assert.ifError(firstError);
  assert.equal(firstSaved.conflict, false);

  const { data: secondSaved, error: secondError } = await owner.client.rpc('save_shared_trip', {
    p_trip_id: secondTrip.id,
    p_expected_version: 1,
    p_state: makeState('Estado da segunda viagem'),
  });
  assert.ifError(secondError);
  assert.equal(secondSaved.conflict, false);

  const { data: trips, error: readError } = await owner.client
    .from('trips').select('id, state').in('id', [firstTrip.id, secondTrip.id]);
  assert.ifError(readError);
  assert.deepEqual(
    Object.fromEntries(trips.map((trip) => [trip.id, trip.state.trip.name])),
    {
      [firstTrip.id]: 'Estado da primeira viagem',
      [secondTrip.id]: 'Estado da segunda viagem',
    },
  );
});

test('AC-HIST-02: histórico é transacional, autenticado e legível apenas por membros', async () => {
  const owner = await createTestUser('history-owner');
  const member = await createTestUser('history-member');
  const outsider = await createTestUser('history-outsider');
  const { error: metadataError } = await member.client.auth.updateUser({ data: { display_name: 'Marina' } });
  assert.ifError(metadataError);
  const trip = await createTrip(owner.client);
  const { data: invitation, error: inviteError } = await owner.client.rpc('create_trip_invite', {
    p_trip_id: trip.id, p_email: member.email,
  });
  assert.ifError(inviteError);
  const { error: acceptError } = await member.client.rpc('accept_trip_invite', { p_token: invitation.token });
  assert.ifError(acceptError);

  const save = (client, state, expected = 1) => client.rpc('save_shared_trip', {
    p_trip_id: trip.id, p_expected_version: expected, p_state: state,
  });
  const concurrent = await Promise.all([
    save(owner.client, { ...makeState('Primeira'), documents: [{ notes: 'segredo de teste' }] }),
    save(member.client, { ...makeState('Segunda'), stays: [{ notes: 'segredo de teste' }] }),
  ]);
  concurrent.forEach(({ error }) => assert.ifError(error));
  assert.equal(concurrent.filter(({ data }) => !data.conflict).length, 1);
  assert.equal(concurrent.filter(({ data }) => data.conflict).length, 1);
  const { data: secondSave, error: secondError } = await save(member.client, {
    ...makeState('Terceira'), stays: [{ notes: 'outro segredo de teste' }],
  }, 2);
  assert.ifError(secondError);
  assert.equal(secondSave.version, 3);

  const { data: history, error: historyError } = await member.client.from('trip_change_history')
    .select('*').eq('trip_id', trip.id).order('version');
  assert.ifError(historyError);
  assert.deepEqual(history.map((entry) => entry.version), [2, 3]);
  assert.equal(history[1].author_name, 'Marina');
  assert.ok(history[1].changes.includes('Hospedagens'));
  assert.ok(!JSON.stringify(history).includes('segredo de teste'));
  assert.ok(history.every((entry) => entry.changed_at && entry.author_id));

  const { data: hidden, error: hiddenError } = await outsider.client.from('trip_change_history').select('*').eq('trip_id', trip.id);
  assert.ifError(hiddenError);
  assert.deepEqual(hidden, []);
  const { error: outsiderSave } = await save(outsider.client, makeState('Sem acesso'), 3);
  assert.ok(outsiderSave);
  const { error: directWrite } = await member.client.from('trip_change_history').insert({
    trip_id: trip.id, version: 4, author_name: 'Forjado', changes: ['Falso'],
  });
  assert.ok(directWrite);

  const { data: thirdSave, error: thirdError } = await save(owner.client, makeState('Sem nome'), 3);
  assert.ifError(thirdError);
  assert.equal(thirdSave.version, 4);
  const { data: latest, error: latestError } = await owner.client.from('trip_change_history')
    .select('author_name, author_id').eq('trip_id', trip.id).eq('version', 4).single();
  assert.ifError(latestError);
  assert.equal(latest.author_name, 'Usuário sem nome');
  const { data: ownerAuth, error: ownerAuthError } = await owner.client.auth.getUser();
  assert.ifError(ownerAuthError);
  assert.equal(latest.author_id, ownerAuth.user.id);
});
