import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi } from '../../src/server/api.ts';

function testEnvironment({ afterRead } = {}) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../../db/001_initial.sql', import.meta.url), 'utf8'));
  const DB = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        async first() { return statement.get(...args) ?? null; },
        async all() {
          const results = statement.all(...args);
          await afterRead?.();
          return { results };
        },
        async run() { return { meta: statement.run(...args) }; },
      };
    },
  };
  const env = { DB };
  return {
    sqlite, env,
    async api(path, { method = 'GET', data, token, origin } = {}) {
      const headers = {};
      if (data !== undefined) headers['Content-Type'] = 'application/json';
      if (token) headers.Authorization = `Bearer ${token}`;
      if (origin) headers.Origin = origin;
      const req = new Request(`https://example.test/api/exchanges${path}`, {
        method, headers, body: data === undefined ? undefined : JSON.stringify(data),
      });
      // Fresh env objects per request exercise durable storage rather than Worker memory.
      const response = await handleApi(req, { ...env });
      return { response, data: await response.json() };
    },
  };
}

test('a host creates a durable exchange without leaking host authority in public reads', async () => {
  const { api, sqlite } = testEnvironment();
  try {
    const { response, data } = await api('', {
      method: 'POST', data: { title: 'Family Chanukah', budget: '$30', date: '2026-12-10' },
    });
    assert.equal(response.status, 201);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.match(data.hostToken, /^[a-f0-9]{64}$/);
    const read = await api(`/${data.exchange.id}`);
    assert.deepEqual(read.data, { exchange: data.exchange });
    assert.equal(data.exchange.title, 'Family Chanukah');
    assert.equal(data.exchange.status, 'open');
  } finally { sqlite.close(); }
});

test('a participant joins privately; only the host can read the roster', async () => {
  const { api, sqlite } = testEnvironment();
  try {
    const { data: { exchange, hostToken } } = await api('', {
      method: 'POST', data: { title: 'Holiday exchange' },
    });
    const path = `/${exchange.id}`;
    const joined = await api(`${path}/participants`, {
      method: 'POST', data: { name: 'Avi', wishlist: 'Private book choice' },
    });
    assert.equal(joined.response.status, 201);
    assert.match(joined.data.participantToken, /^[a-f0-9]{64}$/);
    assert.notEqual(joined.data.participantToken, hostToken);
    assert.equal((await api(`${path}/manage`)).response.status, 401);
    assert.equal((await api(`${path}/manage`, { token: joined.data.participantToken })).response.status, 403);
    const managed = await api(`${path}/manage`, { token: hostToken });
    assert.equal(managed.response.status, 200);
    assert.equal(managed.data.participants.length, 1);
    assert.deepEqual(managed.data.participants[0], { id: managed.data.participants[0].id, name: 'Avi' });
    assert.deepEqual((await api(path)).data, { exchange });
  } finally { sqlite.close(); }
});

test('before a draw, a participant can open only their own reveal and sees no recipient', async () => {
  const { api, sqlite } = testEnvironment();
  try {
    const { data: { exchange, hostToken } } = await api('', {
      method: 'POST', data: { title: 'Pending draw' },
    });
    const path = `/${exchange.id}`;
    const { data: { participantToken } } = await api(`${path}/participants`, {
      method: 'POST', data: { name: 'Avi', wishlist: 'Private wishlist' },
    });
    const own = await api(`${path}/reveal`, { token: participantToken });
    assert.equal(own.response.status, 200);
    assert.deepEqual(own.data, { participant: { name: 'Avi' }, recipient: null });
    assert.equal((await api(`${path}/reveal`, { token: hostToken })).response.status, 403);
    assert.equal((await api(`${path}/reveal`)).response.status, 401);
  } finally { sqlite.close(); }
});

test('the host can draw once and each participant privately receives one different person', async () => {
  const { api, sqlite } = testEnvironment();
  try {
    const { data: { exchange, hostToken } } = await api('', {
      method: 'POST', data: { title: 'Family draw' },
    });
    const path = `/${exchange.id}`;
    assert.equal((await api(`${path}/draw`, { method: 'POST', token: hostToken })).response.status, 409);
    const names = ['Avi', 'Miriam', 'Sam', 'Leah'];
    const people = [];
    for (const name of names) {
      const { data: { participantToken } } = await api(`${path}/participants`, {
        method: 'POST', data: { name, wishlist: `Wish list for ${name}` },
      });
      people.push({ name, participantToken });
    }
    assert.equal((await api(`${path}/draw`, { method: 'POST', token: people[0].participantToken })).response.status, 403);
    const draws = await Promise.all([
      api(`${path}/draw`, { method: 'POST', token: hostToken }),
      api(`${path}/draw`, { method: 'POST', token: hostToken }),
    ]);
    assert.deepEqual(draws.map((draw) => draw.response.status).sort(), [200, 409]);
    assert.deepEqual(draws.find((draw) => draw.response.ok).data, { exchange: { ...exchange, status: 'drawn' } });
    const revealed = await Promise.all(people.map((person) => api(
      `${path}/reveal`, { token: person.participantToken },
    )));
    const recipients = new Set();
    for (let index = 0; index < revealed.length; index++) {
      const { response, data } = revealed[index];
      assert.equal(response.status, 200);
      assert.deepEqual(data.participant, { name: names[index] });
      assert.notEqual(data.recipient.name, names[index]);
      assert.deepEqual(data, {
        participant: { name: names[index] },
        recipient: { name: data.recipient.name, wishlist: `Wish list for ${data.recipient.name}` },
      });
      recipients.add(data.recipient.name);
    }
    assert.deepEqual(recipients, new Set(names));
    const managed = await api(`${path}/manage`, { token: hostToken });
    assert.deepEqual(Object.keys(managed.data).sort(), ['exchange', 'participants']);
    assert.ok(managed.data.participants.every((person) => Object.keys(person).sort().join() === 'id,name'));
    assert.equal((await api(`${path}/participants`, { method: 'POST', data: { name: 'Too late' } })).response.status, 409);
  } finally { sqlite.close(); }
});

test('a join that wins the draw race is included in the final draw', async () => {
  let rosterRead;
  let releaseRoster;
  const drawSnapshotTaken = new Promise((resolve) => { rosterRead = resolve; });
  const continueDraw = new Promise((resolve) => { releaseRoster = resolve; });
  let paused = false;
  const { api, sqlite } = testEnvironment({
    async afterRead() {
      if (paused) return;
      paused = true;
      rosterRead();
      await continueDraw;
    },
  });
  try {
    const { data: { exchange, hostToken } } = await api('', {
      method: 'POST', data: { title: 'Race draw' },
    });
    const path = `/${exchange.id}`;
    const tokens = [];
    for (const name of ['Miriam', 'Leah']) {
      const { data } = await api(`${path}/participants`, { method: 'POST', data: { name } });
      tokens.push(data.participantToken);
    }
    const draw = api(`${path}/draw`, { method: 'POST', token: hostToken });
    await drawSnapshotTaken;
    const timelyJoin = await api(`${path}/participants`, { method: 'POST', data: { name: 'Sam' } });
    tokens.push(timelyJoin.data.participantToken);
    releaseRoster();
    assert.equal(timelyJoin.response.status, 201);
    assert.equal((await draw).response.status, 200);
    const reveals = await Promise.all(tokens.map((token) => api(`${path}/reveal`, { token })));
    assert.ok(reveals.every(({ response, data }) => response.ok && data.recipient),
      'Everyone who joined before the draw was saved receives a match');
    assert.deepEqual(new Set(reveals.map(({ data }) => data.recipient.name)), new Set(['Miriam', 'Leah', 'Sam']));
  } finally {
    releaseRoster();
    sqlite.close();
  }
});
