import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createClient } from '@supabase/supabase-js';

const apiUrl = process.env.SUPABASE_TEST_URL;
const key = process.env.SUPABASE_TEST_ANON_KEY;
if (!apiUrl || !key) throw new Error('Defina SUPABASE_TEST_URL e SUPABASE_TEST_ANON_KEY do Supabase local.');
const endpoint = new URL(apiUrl);
if (endpoint.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname)) {
  throw new Error('Integração bloqueada: use apenas o Supabase local em loopback.');
}

const client = () => createClient(apiUrl, key, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});
const user = async () => {
  const supabase = client();
  const { data, error } = await supabase.auth.signUp({
    email: `photo-${randomUUID()}@example.test`,
    password: `Local-${randomUUID()}-only`,
  });
  assert.ifError(error);
  assert.ok(data.session, 'A confirmação de email deve estar desativada no Supabase local.');
  return { supabase, id: data.user.id };
};
const image = Buffer.from('local test image');
const options = { contentType: 'image/png' };

test('migrations expõem histórico e perfis no schema cache local', async () => {
  const { supabase } = await user();
  for (const [table, columns] of [
    ['trip_change_history', 'trip_id,version,author_id,author_name,changed_at,changes'],
    ['user_profiles', 'user_id,icon,photo_path'],
  ]) {
    const { error } = await supabase.from(table).select(columns).limit(1);
    assert.ifError(error);
  }
});

test('profile-photos: leitura pública, escrita e caminhos restritos ao dono', async () => {
  const owner = await user();
  const other = await user();
  const anonymous = client();
  const bucket = owner.supabase.storage.from('profile-photos');
  const otherBucket = other.supabase.storage.from('profile-photos');
  const path = `${owner.id}/${randomUUID()}.png`;
  const otherPath = `${other.id}/${randomUUID()}.png`;
  const secondPath = `${owner.id}/${randomUUID()}.webp`;
  const maxSizePath = `${owner.id}/${randomUUID()}.jpg`;
  const publicUrl = bucket.getPublicUrl(path).data.publicUrl;

  try {
    assert.ifError((await bucket.upload(path, image, options)).error);
    const publicResponse = await fetch(publicUrl, { redirect: 'error' });
    assert.equal(publicResponse.status, 200);
    assert.deepEqual(Buffer.from(await publicResponse.arrayBuffer()), image);

    assert.ifError((await bucket.update(path, Buffer.from('updated'), options)).error);
    assert.ifError((await bucket.upload(secondPath, image, { contentType: 'image/webp' })).error);
    assert.ok((await otherBucket.upload(`${owner.id}/${randomUUID()}.png`, image, options)).error);
    assert.ok((await anonymous.storage.from('profile-photos').upload(`${owner.id}/${randomUUID()}.png`, image, options)).error);
    assert.ok((await otherBucket.update(path, image, options)).error);
    assert.ok((await bucket.move(path, otherPath)).error);
    await otherBucket.remove([path]);
    const afterUnauthorizedDelete = await fetch(publicUrl, { redirect: 'error' });
    assert.equal(afterUnauthorizedDelete.status, 200);
    assert.equal(await afterUnauthorizedDelete.text(), 'updated');

    for (const invalid of [
      `${owner.id}/nested/${randomUUID()}.png`, `${owner.id}/photo.png`,
      `${owner.id}/${randomUUID()}.gif`, `${owner.id}/${randomUUID()}.png/extra`,
    ]) {
      assert.ok((await bucket.upload(invalid, image, options)).error, `caminho inválido: ${invalid}`);
    }
    assert.ok((await bucket.upload(`${owner.id}/${randomUUID()}.png`, image, { contentType: 'image/gif' })).error);
    assert.ok((await bucket.upload(`${owner.id}/${randomUUID()}.jpg`, Buffer.alloc(2097153), { contentType: 'image/jpeg' })).error);
    assert.ifError((await bucket.upload(maxSizePath, Buffer.alloc(2097152), { contentType: 'image/jpeg' })).error);

    assert.ifError((await owner.supabase.from('user_profiles').upsert({
      user_id: owner.id, icon: null, photo_path: path,
    })).error);
    for (const invalid of [otherPath, `${owner.id}/nested/${randomUUID()}.png`, `${owner.id}/photo.png`, '']) {
      assert.ok((await owner.supabase.from('user_profiles').update({ photo_path: invalid }).eq('user_id', owner.id)).error);
    }
    assert.ok((await other.supabase.from('user_profiles').upsert({
      user_id: owner.id, icon: null, photo_path: path,
    })).error);
    assert.ifError((await owner.supabase.from('user_profiles').update({ photo_path: null }).eq('user_id', owner.id)).error);
    assert.ifError((await bucket.remove([path, secondPath])).error);
    assert.notEqual((await fetch(publicUrl, { redirect: 'error' })).status, 200);
  } finally {
    // Accounts and any boundary-test objects are removed by the documented local reset.
    await bucket.remove([path, secondPath, maxSizePath]);
  }
});
