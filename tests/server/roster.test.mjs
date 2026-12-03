import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { migrateLocal } from '../../scripts/migrations.mjs';
import { sqliteD1 } from '../../scripts/sqlite-d1.mjs';
import { handleApi } from '../../src/server/api.ts';

async function fixture() {
  const db = new DatabaseSync(':memory:');
  await migrateLocal(db);
  const env = { DB: sqliteD1(db) };
  const origin = 'https://exchange.test';
  const base = '/api/exchanges';
  async function request(path, { token, data, method = data ? 'POST' : 'GET' } = {}) {
    const headers = new Headers();
    if (token) headers.set('authorization', 'Bearer ' + token);
    if (data) headers.set('content-type', 'application/json');
    const response = await handleApi(new Request(origin + base + path, {
      method, headers, body: data && JSON.stringify(data),
    }), env);
    return { status: response.status, data: await response.json() };
  }
  const { data: { exchange, hostToken } } = await request('', { data: { title: 'Private family exchange' } });
  const path = '/' + exchange.id;
  const get = (endpoint = '', token) => request(path + endpoint, { token });
  const post = (endpoint, data, token = hostToken) => request(path + endpoint, { data, token });
  return { db, exchange, hostToken, get, post, request };
}

test('invite is required for metadata and enrollment, and replacing it disables the old invite', async () => {
  const f = await fixture();
  try {
    assert.equal((await f.get()).status, 401);
    const first = (await f.post('/invite', {})).data.inviteToken;
    assert.equal((await f.get('', first)).data.exchange.title, 'Private family exchange');
    const second = (await f.post('/invite', {})).data.inviteToken;
    assert.notEqual(second, first);
    assert.equal((await f.get('', first)).status, 403);
    assert.equal((await f.post('/participants', { name: 'Avi' }, first)).status, 403);
    assert.equal((await f.post('/participants', { name: 'Avi' }, second)).status, 201);
  } finally { f.db.close(); }
});

test('only approved guests enter the draw, and organizers can remove an entry before drawing', async () => {
  const f = await fixture();
  try {
    const invite = (await f.post('/invite', {})).data.inviteToken;
    const join = async (name) => (await f.post('/participants', { name }, invite)).data.participantToken;
    const first = await join('Avi');
    const second = await join('Leah');
    const pending = await join('Miriam');
    const removed = await join('Sam');
    assert.equal((await f.get('/reveal', first)).data.participant.status, 'pending');
    const roster = (await f.get('/manage', f.hostToken)).data.participants;
    assert.ok(roster.every(p => p.status === 'pending'));
    const rosterAction = (name, action, token = f.hostToken) => f.post('/roster', {
      participantId: roster.find(p => p.name === name).id, action,
    }, token);
    assert.equal((await rosterAction('Avi', 'approve', first)).status, 403);
    assert.equal((await f.post('/draw', {})).status, 409);
    assert.equal((await rosterAction('Avi', 'approve')).status, 200);
    assert.equal((await rosterAction('Leah', 'approve')).status, 200);
    assert.equal((await rosterAction('Sam', 'remove')).status, 200);
    assert.equal((await f.get('/reveal', removed)).status, 403);
    assert.equal((await f.post('/draw', {})).status, 200);
    assert.equal((await f.get('/reveal', first)).data.recipient.name, 'Leah');
    assert.equal((await f.get('/reveal', second)).data.recipient.name, 'Avi');
    assert.equal((await f.get('/reveal', pending)).data.recipient, null);
    assert.equal((await rosterAction('Miriam', 'approve')).status, 409);
  } finally { f.db.close(); }
});
