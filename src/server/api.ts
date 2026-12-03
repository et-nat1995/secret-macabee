type Value = string | number | null;

interface Statement {
  bind(...values: Value[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number | bigint } }>;
}

export interface ApiEnv {
  DB: { prepare(sql: string): Statement };
}

type Exchange = {
  id: string;
  title: string;
  budget: string | null;
  date: string | null;
  status: 'open' | 'drawn';
};

const fields = 'id, title, budget, date, status';
const headers = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const bodyLimit = 16_384;

function json(payload: unknown, status = 200) {
  return Response.json(payload, { status, headers });
}

function fail(status: number, message: string) {
  return json({ error: { message } }, status);
}

class InputError extends Error {}

function text(value: unknown, max: number, label: string, optional = false) {
  if (optional && (value === undefined || value === null)) return null;
  if (typeof value !== 'string' || value.includes('\0'))
    throw new InputError(`Enter a valid ${label}.`);
  const trimmed = value.trim();
  if (!trimmed && optional) return null;
  if (!trimmed || trimmed.length > max)
    throw new InputError(`Enter a ${label} between 1 and ${max} characters.`);
  return trimmed;
}

function date(value: unknown) {
  const clean = text(value, 10, 'exchange date', true);
  if (!clean) return null;
  const parsed = new Date(clean + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean) || !Number.isFinite(parsed.valueOf()) ||
      parsed.toISOString().slice(0, 10) !== clean)
    throw new InputError('Enter a valid exchange date.');
  return clean;
}

async function payload(request: Request): Promise<Record<string, unknown>> {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    throw new InputError('Send a JSON request.');
  const reader = request.body?.getReader();
  if (!reader) throw new InputError('Send a JSON request.');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let body = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > bodyLimit) throw new InputError('This request is too large.');
      body += decoder.decode(value, { stream: true });
    }
    const parsed: unknown = JSON.parse(body + decoder.decode());
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      throw new InputError('Send a JSON object.');
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('Send valid JSON.');
  } finally {
    if (bytes > bodyLimit) void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function randomToken() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

async function hash(token: string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))));
}

async function createExchange(request: Request, env: ApiEnv) {
  const input = await payload(request);
  const title = text(input.title, 100, 'exchange name');
  const budget = text(input.budget, 40, 'gift budget', true);
  const exchangeDate = date(input.date);
  const hostToken = randomToken();
  const exchange = await env.DB.prepare(
    `INSERT INTO exchanges (id,title,budget,date,host_token_hash)
     VALUES (?1,?2,?3,?4,?5) RETURNING ${fields}`,
  ).bind(crypto.randomUUID(), title, budget, exchangeDate, await hash(hostToken)).first<Exchange>();
  if (!exchange) throw new Error('No exchange was written');
  return json({ exchange, hostToken }, 201);
}

async function getExchange(env: ApiEnv, id: string) {
  const exchange = await env.DB.prepare(`SELECT ${fields} FROM exchanges WHERE id = ?1`)
    .bind(id).first<Exchange>();
  return exchange ? json({ exchange }) : fail(404, 'This exchange was not found.');
}

const rosterLimit = 100;

async function credentials(request: Request) {
  const raw = request.headers.get('authorization');
  const token = /^Bearer ([a-f0-9]{64})$/i.exec(raw ?? '')?.[1];
  return token ? hash(token) : null;
}

function missingLink() {
  return fail(401, 'Open your private link to continue.');
}

function invalidLink() {
  return fail(403, 'This private link does not work for this exchange.');
}

async function joinExchange(request: Request, env: ApiEnv, id: string) {
  const input = await payload(request);
  const name = text(input.name, 80, 'display name');
  const wishlist = text(input.wishlist, 1500, 'wish list', true);
  const participantToken = randomToken();
  // The open check and participant insert share one database write transaction.
  const participant = await env.DB.prepare(
    `INSERT INTO participants (exchange_id,id,name,wishlist,token_hash)
     SELECT id, ?2, ?3, ?4, ?5 FROM exchanges
      WHERE id = ?1 AND status = 'open' AND roster_version < ?6
     RETURNING id`,
  ).bind(id, crypto.randomUUID(), name, wishlist, await hash(participantToken), rosterLimit)
   .first<{ id: string }>();
  if (participant) return json({ participantToken }, 201);

  const exchange = await env.DB.prepare('SELECT status FROM exchanges WHERE id = ?1')
    .bind(id).first<{ status: Exchange['status'] }>();
  if (!exchange) return fail(404, 'This exchange was not found.');
  return fail(409, exchange.status === 'drawn'
    ? 'The names have already been drawn. This exchange is closed to new participants.'
    : 'This exchange has reached its participant limit.');
}

async function readHostExchange(env: ApiEnv, id: string, hostHash: string) {
  return env.DB.prepare(`SELECT ${fields} FROM exchanges WHERE id = ?1 AND host_token_hash = ?2`)
    .bind(id, hostHash).first<Exchange>();
}

async function manageExchange(request: Request, env: ApiEnv, id: string) {
  const hostHash = await credentials(request);
  if (!hostHash) return missingLink();
  const exchange = await readHostExchange(env, id, hostHash);
  if (!exchange) return invalidLink();
  const { results: participants } = await env.DB.prepare(
    `SELECT id, name FROM participants WHERE exchange_id = ?1
      ORDER BY name COLLATE NOCASE, id`,
  ).bind(id).all<{ id: string; name: string }>();
  return json({ exchange, participants });
}

async function revealRecipient(request: Request, env: ApiEnv, id: string) {
  const participantHash = await credentials(request);
  if (!participantHash) return missingLink();
  const row = await env.DB.prepare(
    `SELECT giver.name, recipient.name AS recipient_name, recipient.wishlist
       FROM participants giver
       JOIN exchanges exchange ON exchange.id = giver.exchange_id
       LEFT JOIN participants recipient
         ON recipient.exchange_id = giver.exchange_id
        AND recipient.id = json_extract(exchange.assignments, '$."' || giver.id || '"')
      WHERE giver.exchange_id = ?1 AND giver.token_hash = ?2`,
  ).bind(id, participantHash)
   .first<{ name: string; recipient_name: string | null; wishlist: string | null }>();
  if (!row) return invalidLink();
  return json({
    participant: { name: row.name },
    recipient: row.recipient_name === null ? null : { name: row.recipient_name, wishlist: row.wishlist },
  });
}

function randomIndex(size: number) {
  const sample = new Uint32Array(1);
  const range = 2 ** 32;
  const threshold = range - (range % size);
  do crypto.getRandomValues(sample);
  while (sample[0] >= threshold);
  return sample[0] % size;
}

/** A uniformly sampled derangement; rejection excludes only self-matches. */
function makeDraw(ids: string[]) {
  for (let attempt = 0; attempt < 128; attempt++) {
    const recipients = [...ids];
    for (let index = recipients.length - 1; index > 0; index--) {
      const choice = randomIndex(index + 1);
      [recipients[index], recipients[choice]] = [recipients[choice], recipients[index]];
    }
    if (recipients.every((recipient, index) => recipient !== ids[index]))
      return JSON.stringify(Object.fromEntries(ids.map((giver, index) => [giver, recipients[index]])));
  }
  throw new Error('Could not draw names');
}

async function drawExchange(request: Request, env: ApiEnv, id: string) {
  const hostHash = await credentials(request);
  if (!hostHash) return missingLink();
  for (let attempt = 0; attempt < 5; attempt++) {
    // Read one consistent roster and version without ever selecting stored assignments.
    const { results } = await env.DB.prepare(
      `SELECT exchange.status, exchange.roster_version, participant.id AS participant_id
         FROM exchanges exchange
         LEFT JOIN participants participant ON participant.exchange_id = exchange.id
        WHERE exchange.id = ?1 AND exchange.host_token_hash = ?2
        ORDER BY participant.id`,
    ).bind(id, hostHash)
     .all<{ status: Exchange['status']; roster_version: number; participant_id: string | null }>();
    const head = results[0];
    if (!head) return invalidLink();
    if (head.status !== 'open') return fail(409, 'This exchange has already been drawn.');
    const participants = results.flatMap((row) => row.participant_id ? [row.participant_id] : []);
    if (participants.length < 2) return fail(409, 'At least two people need to join before drawing names.');

    // Compare-and-swap the full draw (including open → drawn) in one DB write.
    // If a join won instead, retry from its newer roster. If a draw won, return 409.
    const exchange = await env.DB.prepare(
      `UPDATE exchanges SET assignments = ?3, status = 'drawn'
        WHERE id = ?1 AND host_token_hash = ?2 AND status = 'open'
          AND roster_version = ?4
       RETURNING ${fields}`,
    ).bind(id, hostHash, makeDraw(participants), head.roster_version).first<Exchange>();
    if (exchange) return json({ exchange });
  }
  return fail(409, 'The roster is changing. Try the draw again.');
}

export async function handleApi(request: Request, env: ApiEnv): Promise<Response> {
  try {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    if (request.method === 'POST' && origin !== null && origin !== url.origin)
      return fail(403, 'Open the exchange website to make changes.');
    if (url.pathname === '/api/exchanges' && request.method === 'POST')
      return await createExchange(request, env);
    const parts = url.pathname.split('/');
    const [, api, exchanges, inputId, action] = parts;
    if (api === 'api' && exchanges === 'exchanges' && inputId && uuid.test(inputId) &&
        (parts.length === 4 || (parts.length === 5 && action))) {
      const id = inputId.toLowerCase();
      if (!action && request.method === 'GET') return await getExchange(env, id);
      if (action === 'participants' && request.method === 'POST')
        return await joinExchange(request, env, id);
      if (action === 'manage' && request.method === 'GET')
        return await manageExchange(request, env, id);
      if (action === 'reveal' && request.method === 'GET')
        return await revealRecipient(request, env, id);
      if (action === 'draw' && request.method === 'POST')
        return await drawExchange(request, env, id);
    }
    return fail(404, 'This request was not found.');
  } catch (error) {
    if (error instanceof InputError) return fail(400, error.message);
    return fail(500, 'The exchange could not be processed. Please try again.');
  }
}
