import type { ApiEnv } from '../env';
import { fail, json, payload } from '../http';
import { credentials, hash, randomToken } from './credentials';
import { makeDraw } from './draw';
import { exchangeDate, text } from './input';
import {
  findExchange, findOrganizerExchange, findReveal, insertExchange, joinOpenExchange,
  listParticipants, readDrawSnapshot, saveDraw,
} from './repository';

const rosterLimit = 100;
const missingLink = () => fail(401, 'Open your private link to continue.');
const invalidLink = () => fail(403, 'This private link does not work for this exchange.');
const notFound = () => fail(404, 'This exchange was not found.');

export async function createExchange(request: Request, { DB }: ApiEnv) {
  const input = await payload(request);
  const title = text(input.title, 100, 'exchange name');
  const budget = text(input.budget, 40, 'gift budget', true);
  const date = exchangeDate(input.date);
  const hostToken = randomToken();
  const exchange = await insertExchange(DB, crypto.randomUUID(), {
    title, budget, date, hostHash: await hash(hostToken),
  });
  if (!exchange) throw new Error('No exchange was written');
  return json({ exchange, hostToken }, 201);
}

export async function getExchange({ DB }: ApiEnv, id: string) {
  const exchange = await findExchange(DB, id);
  return exchange ? json({ exchange }) : notFound();
}

export async function joinExchange(request: Request, { DB }: ApiEnv, id: string) {
  const input = await payload(request);
  const name = text(input.name, 80, 'display name');
  const wishlist = text(input.wishlist, 1500, 'wish list', true);
  const participantToken = randomToken();
  const participant = await joinOpenExchange(DB, id, {
    id: crypto.randomUUID(), name, wishlist, tokenHash: await hash(participantToken),
  }, rosterLimit);
  if (participant) return json({ participantToken }, 201);

  const exchange = await findExchange(DB, id);
  if (!exchange) return notFound();
  return fail(409, exchange.status === 'drawn'
    ? 'The names have already been drawn. This exchange is closed to new participants.'
    : 'This exchange has reached its participant limit.');
}

export async function manageExchange(request: Request, { DB }: ApiEnv, id: string) {
  const hostHash = await credentials(request);
  if (!hostHash) return missingLink();
  const exchange = await findOrganizerExchange(DB, id, hostHash);
  if (!exchange) return invalidLink();
  return json({ exchange, participants: await listParticipants(DB, id) });
}

export async function revealRecipient(request: Request, { DB }: ApiEnv, id: string) {
  const participantHash = await credentials(request);
  if (!participantHash) return missingLink();
  const row = await findReveal(DB, id, participantHash);
  if (!row) return invalidLink();
  return json({
    participant: { name: row.name },
    recipient: row.recipient_name === null ? null : { name: row.recipient_name, wishlist: row.wishlist },
  });
}

export async function drawExchange(request: Request, { DB }: ApiEnv, id: string) {
  const hostHash = await credentials(request);
  if (!hostHash) return missingLink();
  for (let attempt = 0; attempt < 5; attempt++) {
    const snapshot = await readDrawSnapshot(DB, id, hostHash);
    if (!snapshot) return invalidLink();
    if (snapshot.status !== 'open') return fail(409, 'This exchange has already been drawn.');
    if (snapshot.participantIds.length < 2)
      return fail(409, 'At least two people need to join before drawing names.');
    const exchange = await saveDraw(DB, id, hostHash, {
      version: snapshot.version,
      assignments: makeDraw(snapshot.participantIds),
    });
    if (exchange) return json({ exchange });
  }
  return fail(409, 'The roster is changing. Try the draw again.');
}
