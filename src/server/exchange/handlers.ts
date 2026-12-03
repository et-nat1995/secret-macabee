import type { ApiEnv } from "../env";
import { fail, InputError, json, payload, uuid } from "../http";
import { rateLimitRequest } from "../rate-limit";
import { credentials, hash, randomToken } from "./credentials";
import { makeDraw } from "./draw";
import { exchangeDate, text } from "./input";
import {
  deleteExchange,
  findInvitedExchange,
  findOrganizerExchange,
  findParticipantCredential,
  findReveal,
  insertExchange,
  joinOpenExchange,
  listParticipants,
  readDrawSnapshot,
  replaceInvite,
  replaceOrganizerCredential,
  replaceParticipantCredential,
  saveDraw,
  updateRoster,
} from "./repository";

const rosterLimit = 100;
const missingLink = () => fail(401, "Open your private link to continue.");
const invalidLink = () => fail(403, "This private link does not work for this exchange.");
const invalidInvite = () =>
  fail(403, "This invitation is no longer valid. Ask your organizer for a new link.");

export async function createExchange(request: Request, { DB }: ApiEnv) {
  const input = await payload(request);
  const title = text(input.title, 100, "exchange name");
  const budget = text(input.budget, 40, "gift budget", true);
  const date = exchangeDate(input.date);
  const limited = await rateLimitRequest(request, { DB }, { kind: "create" });
  if (limited) return limited;
  const hostToken = randomToken();
  const exchange = await insertExchange(DB, crypto.randomUUID(), {
    title,
    budget,
    date,
    hostHash: await hash(hostToken),
  });
  if (!exchange) throw new Error("No exchange was written");
  return json({ exchange, hostToken }, 201);
}

export async function getExchange(request: Request, { DB }: ApiEnv, id: string) {
  const inviteHash = await credentials(request);
  if (!inviteHash) return missingLink();
  const exchange = await findInvitedExchange(DB, id, inviteHash);
  if (!exchange) return invalidInvite();
  return (
    (await rateLimitRequest(request, { DB }, { kind: "read", exchangeId: id })) ??
    json({ exchange })
  );
}

export async function joinExchange(request: Request, { DB }: ApiEnv, id: string) {
  const inviteHash = await credentials(request);
  if (!inviteHash) return missingLink();
  const exchange = await findInvitedExchange(DB, id, inviteHash);
  if (!exchange) return invalidInvite();
  const limited = await rateLimitRequest(request, { DB }, { kind: "join", exchangeId: id });
  if (limited) return limited;
  const input = await payload(request);
  const name = text(input.name, 80, "display name");
  const wishlist = text(input.wishlist, 1500, "wish list", true);
  const participantToken = randomToken();
  const participant = await joinOpenExchange(
    DB,
    id,
    inviteHash,
    {
      id: crypto.randomUUID(),
      name,
      wishlist,
      tokenHash: await hash(participantToken),
    },
    rosterLimit,
  );
  if (participant) return json({ participantToken }, 201);

  const current = await findInvitedExchange(DB, id, inviteHash);
  if (!current) return invalidInvite();
  return fail(
    409,
    current.status === "drawn"
      ? "The names have already been drawn. This exchange is closed to new participants."
      : "This exchange has reached its participant limit.",
  );
}

export async function createInvite(request: Request, { DB }: ApiEnv, id: string) {
  const hostHash = await credentials(request);
  if (!hostHash) return missingLink();
  const exchange = await findOrganizerExchange(DB, id, hostHash);
  if (!exchange) return invalidLink();
  const limited = await rateLimitRequest(request, { DB }, { kind: "write", exchangeId: id });
  if (limited) return limited;
  const inviteToken = randomToken();
  const changed = await replaceInvite(DB, id, hostHash, await hash(inviteToken));
  return changed ? json({ inviteToken }) : fail(409, "Invites are available only before the draw.");
}

export async function changeRoster(request: Request, { DB }: ApiEnv, id: string) {
  const hostHash = await credentials(request);
  if (!hostHash) return missingLink();
  if (!(await findOrganizerExchange(DB, id, hostHash))) return invalidLink();
  const { participantId, action } = await payload(request);
  if (
    typeof participantId !== "string" ||
    !uuid.test(participantId) ||
    (action !== "approve" && action !== "remove")
  ) {
    throw new InputError("Choose a valid roster entry and action.");
  }
  const limited = await rateLimitRequest(request, { DB }, { kind: "write", exchangeId: id });
  if (limited) return limited;
  const changed = await updateRoster(DB, id, hostHash, participantId.toLowerCase(), action);
  return changed ? json({ updated: true }) : fail(409, "That entry is no longer editable.");
}

export async function manageExchange(request: Request, { DB }: ApiEnv, id: string) {
  const hostHash = await credentials(request);
  if (!hostHash) return missingLink();
  const exchange = await findOrganizerExchange(DB, id, hostHash);
  if (!exchange) return invalidLink();
  const limited = await rateLimitRequest(request, { DB }, { kind: "read", exchangeId: id });
  return limited ?? json({ exchange, participants: await listParticipants(DB, id) });
}

export async function revealRecipient(request: Request, { DB }: ApiEnv, id: string) {
  const participantHash = await credentials(request);
  if (!participantHash) return missingLink();
  const row = await findReveal(DB, id, participantHash);
  if (!row) return invalidLink();
  const limited = await rateLimitRequest(request, { DB }, { kind: "read", exchangeId: id });
  if (limited) return limited;
  return json({
    participant: { name: row.name, status: row.status },
    exchangeStatus: row.exchange_status,
    recipient:
      row.recipient_name === null ? null : { name: row.recipient_name, wishlist: row.wishlist },
  });
}

export async function drawExchange(request: Request, { DB }: ApiEnv, id: string) {
  const hostHash = await credentials(request);
  if (!hostHash) return missingLink();
  for (let attempt = 0; attempt < 5; attempt++) {
    const snapshot = await readDrawSnapshot(DB, id, hostHash);
    if (!snapshot) return invalidLink();
    if (attempt === 0) {
      const limited = await rateLimitRequest(request, { DB }, { kind: "write", exchangeId: id });
      if (limited) return limited;
    }
    if (snapshot.status !== "open") return fail(409, "This exchange has already been drawn.");
    if (snapshot.participantIds.length < 2)
      return fail(409, "Approve at least two guests before drawing names.");
    const exchange = await saveDraw(DB, id, hostHash, {
      version: snapshot.version,
      assignments: makeDraw(snapshot.participantIds),
    });
    if (exchange) return json({ exchange });
  }
  return fail(409, "The roster is changing. Try the draw again.");
}

export async function rotateOrganizerLink(request: Request, { DB }: ApiEnv, id: string) {
  const currentHash = await credentials(request);
  if (!currentHash) return missingLink();
  if (!(await findOrganizerExchange(DB, id, currentHash))) return invalidLink();
  const limited = await rateLimitRequest(request, { DB }, { kind: "write", exchangeId: id });
  if (limited) return limited;
  const hostToken = randomToken();
  const row = await replaceOrganizerCredential(DB, id, currentHash, await hash(hostToken));
  return row ? json({ hostToken }) : invalidLink();
}

export async function rotateParticipantLink(request: Request, { DB }: ApiEnv, id: string) {
  const currentHash = await credentials(request);
  if (!currentHash) return missingLink();
  if (!(await findParticipantCredential(DB, id, currentHash))) return invalidLink();
  const limited = await rateLimitRequest(request, { DB }, { kind: "write", exchangeId: id });
  if (limited) return limited;
  const participantToken = randomToken();
  const row = await replaceParticipantCredential(DB, id, currentHash, await hash(participantToken));
  return row ? json({ participantToken }) : invalidLink();
}

export async function removeExchange(request: Request, { DB }: ApiEnv, id: string) {
  const hostHash = await credentials(request);
  if (!hostHash) return missingLink();
  if (!(await findOrganizerExchange(DB, id, hostHash))) return invalidLink();
  const limited = await rateLimitRequest(request, { DB }, { kind: "write", exchangeId: id });
  if (limited) return limited;
  return (await deleteExchange(DB, id, hostHash)) ? json({ deleted: true }) : invalidLink();
}
