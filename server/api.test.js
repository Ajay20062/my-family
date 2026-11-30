import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { createApp } from '../server/app.js';

let app, base, dir;
const people = {};

before(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'family-'));
  // TEST_MONGODB_URI should point to an empty, disposable database.
  app = await createApp({
    dataDir: dir,
    mongoUri: process.env.TEST_MONGODB_URI,
    jwtSecret: 'test-secret',
  });
  await new Promise((r) => app.server.listen(0, r));
  base = `http://localhost:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  await rm(dir, { recursive: true, force: true });
});

async function call(method, url, { who, body, form } = {}) {
  const headers = {};
  if (who) headers.Authorization = `Bearer ${people[who].token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + '/api' + url, {
    method,
    headers,
    body: form || (body && JSON.stringify(body)),
  });
  const isJson = res.headers.get('content-type')?.includes('json');
  return { status: res.status, data: isJson ? await res.json() : await res.arrayBuffer() };
}

test('register and login', async () => {
  for (const who of ['asha', 'ravi', 'stranger']) {
    const r = await call('POST', '/auth/register', {
      body: { name: who, email: `${who}@example.com`, password: 'password123' },
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.user.passwordHash, undefined);
    people[who] = r.data;
  }
  const dup = await call('POST', '/auth/register', {
    body: { name: 'x', email: 'ASHA@example.com', password: 'password123' },
  });
  assert.equal(dup.status, 409);
  const ok = await call('POST', '/auth/login', {
    body: { email: 'asha@example.com', password: 'password123' },
  });
  assert.equal(ok.status, 200);
  const bad = await call('POST', '/auth/login', {
    body: { email: 'asha@example.com', password: 'wrongpass1' },
  });
  assert.equal(bad.status, 401);
  const inject = await call('POST', '/auth/login', {
    body: { email: { $ne: null }, password: 'x' },
  });
  assert.equal(inject.status, 400);
  assert.equal((await call('GET', '/me')).status, 401);
});

test('repeated wrong passwords are blocked', async () => {
  const body = { email: 'nobody@example.com', password: 'wrongpass1' };
  for (let i = 0; i < 10; i++)
    assert.equal((await call('POST', '/auth/login', { body })).status, 401);
  assert.equal((await call('POST', '/auth/login', { body })).status, 429);
});

test('create and join a family', async () => {
  assert.equal((await call('GET', '/tasks', { who: 'asha' })).status, 403);
  const made = await call('POST', '/family', { who: 'asha', body: { name: 'Sharma Family' } });
  assert.equal(made.status, 201);
  assert.match(made.data.family.code, /^[A-Z2-9]{8}$/);
  const joined = await call('POST', '/family/join', {
    who: 'ravi',
    body: { code: made.data.family.code.toLowerCase() },
  });
  assert.equal(joined.data.members.length, 2);
  assert.equal(
    (await call('POST', '/family/join', { who: 'stranger', body: { code: 'NOPE' } })).status,
    404
  );
  await call('POST', '/family', { who: 'stranger', body: { name: 'Other' } });
});

for (const [name, create, change] of [
  ['events', { title: 'Picnic', date: '2026-12-05' }, { title: 'Beach picnic' }],
  ['tasks', { title: 'Wash car' }, { done: true }],
  ['shopping', { name: 'Milk', qty: '2 L' }, { bought: true }],
]) {
  test(`${name}: create, update, isolate, delete`, async () => {
    const made = await call('POST', `/${name}`, { who: 'asha', body: create });
    assert.equal(made.status, 201);
    const id = made.data._id;
    assert.equal((await call('GET', `/${name}`, { who: 'ravi' })).data.length, 1);
    const upd = await call('PATCH', `/${name}/${id}`, { who: 'ravi', body: change });
    assert.equal(upd.status, 200);
    for (const [k, v] of Object.entries(change)) assert.equal(upd.data[k], v);
    assert.equal((await call('GET', `/${name}`, { who: 'stranger' })).data.length, 0);
    assert.equal(
      (await call('PATCH', `/${name}/${id}`, { who: 'stranger', body: change })).status,
      404
    );
    assert.equal((await call('DELETE', `/${name}/${id}`, { who: 'stranger' })).status, 404);
    assert.equal((await call('DELETE', `/${name}/${id}`, { who: 'asha' })).status, 204);
  });
}

test('invalid input is rejected', async () => {
  const post = (url, body) => call('POST', url, { who: 'asha', body }).then((r) => r.status);
  assert.equal(await post('/events', { title: 'x', date: '2026-02-30' }), 400);
  assert.equal(await post('/events', { title: 'x', date: '2026-02-10', time: '25:00' }), 400);
  assert.equal(await post('/tasks', { title: '   ' }), 400);
  assert.equal(await post('/tasks', { title: 'x', assigneeId: people.stranger.user.id }), 400);
  assert.equal(await post('/shopping', { name: ['a'] }), 400);
});

test('clear bought items', async () => {
  await call('POST', '/shopping', { who: 'asha', body: { name: 'Rice', bought: true } });
  await call('POST', '/shopping', { who: 'asha', body: { name: 'Dal' } });
  assert.equal((await call('POST', '/shopping-clear', { who: 'ravi' })).data.removed, 1);
  assert.equal((await call('GET', '/shopping', { who: 'asha' })).data.length, 1);
});

test('chat is live, private, and only the author can delete', async () => {
  const connect = (who) =>
    new Promise((resolve, reject) => {
      const s = io(base, { auth: { token: people[who].token }, transports: ['websocket'] });
      s.on('connect', () => resolve(s));
      s.on('connect_error', reject);
    });
  const ravi = await connect('ravi');
  const stranger = await connect('stranger');
  let leaked = false;
  stranger.on('changed', () => (leaked = true));
  const heard = new Promise((r) => ravi.once('changed', r));
  const msg = await call('POST', '/messages', { who: 'asha', body: { body: 'Dinner at 8' } });
  assert.equal(await heard, 'messages');
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(leaked, false);
  ravi.close();
  stranger.close();
  assert.equal((await call('GET', '/messages', { who: 'stranger' })).data.length, 0);
  assert.equal((await call('DELETE', `/messages/${msg.data._id}`, { who: 'ravi' })).status, 404);
  assert.equal((await call('DELETE', `/messages/${msg.data._id}`, { who: 'asha' })).status, 204);
});

test('photos: upload, view, isolate, reject non-images, delete', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWMvMAAAAABJRU5ErkJggg==',
    'base64'
  );
  const form = (bytes) => {
    const f = new FormData();
    f.append('caption', 'Holiday');
    f.append('photo', new Blob([bytes], { type: 'image/png' }), 'a.png');
    return f;
  };
  const up = await call('POST', '/photos', { who: 'asha', form: form(png) });
  assert.equal(up.status, 201);
  const file = await call('GET', `/photos/${up.data._id}/file`, { who: 'ravi' });
  assert.equal(file.data.byteLength, png.length);
  assert.equal((await call('GET', `/photos/${up.data._id}/file`, { who: 'stranger' })).status, 404);
  assert.equal(
    (await call('POST', '/photos', { who: 'asha', form: form('<script>') })).status,
    400
  );
  assert.equal(
    (await call('POST', '/photos', { who: 'asha', form: form(Buffer.alloc(6 * 1024 * 1024)) }))
      .status,
    413
  );
  assert.equal((await call('DELETE', `/photos/${up.data._id}`, { who: 'ravi' })).status, 204);
});

test('location sharing is opt-in and leaving removes it', async () => {
  assert.equal((await call('GET', '/locations', { who: 'asha' })).data.length, 0);
  assert.equal(
    (await call('PUT', '/locations/me', { who: 'ravi', body: { lat: 13.08, lng: 80.27 } })).status,
    200
  );
  assert.equal(
    (await call('PUT', '/locations/me', { who: 'ravi', body: { lat: 200, lng: 0 } })).status,
    400
  );
  assert.equal((await call('GET', '/locations', { who: 'asha' })).data.length, 1);
  assert.equal((await call('GET', '/locations', { who: 'stranger' })).data.length, 0);
  await call('POST', '/tasks', {
    who: 'asha',
    body: { title: 'Bins', assigneeId: people.ravi.user.id },
  });
  await call('POST', '/family/leave', { who: 'ravi' });
  assert.equal((await call('GET', '/locations', { who: 'asha' })).data.length, 0);
  assert.equal((await call('GET', '/tasks', { who: 'asha' })).data[0].assigneeId, null);
  assert.equal((await call('GET', '/tasks', { who: 'ravi' })).status, 403);
});
