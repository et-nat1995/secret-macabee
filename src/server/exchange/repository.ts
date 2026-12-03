import type { ApiEnv } from "../env";
import type { Exchange, Participant, RosterStatus } from "../../domain/exchange";

const fields = "id, title, budget, date, status";
const privateLinkLifetime = 180 * 86400;
const inviteLifetime = 30 * 86400;

export function insertExchange(
  db: ApiEnv["DB"],
  id: string,
  values: { title: string; budget: string | null; date: string | null; hostHash: string },
) {
  return db
    .prepare(
      `INSERT INTO exchanges (id,title,budget,date,host_token_hash,host_expires_at)
     VALUES (?1,?2,?3,?4,?5,unixepoch() + ?6) RETURNING ${fields}`,
    )
    .bind(id, values.title, values.budget, values.date, values.hostHash, privateLinkLifetime)
    .first<Exchange>();
}

export function findInvitedExchange(db: ApiEnv["DB"], id: string, inviteHash: string) {
  return db
    .prepare(
      `SELECT ${fields} FROM exchanges WHERE id = ?1 AND invite_token_hash = ?2 AND invite_expires_at > unixepoch()`,
    )
    .bind(id, inviteHash)
    .first<Exchange>();
}

export function replaceInvite(db: ApiEnv["DB"], id: string, hostHash: string, nextHash: string) {
  return db
    .prepare(
      `UPDATE exchanges SET invite_token_hash = ?3, invite_expires_at = unixepoch() + ?4
      WHERE id = ?1 AND host_token_hash = ?2 AND host_expires_at > unixepoch() AND status = 'open'
      RETURNING id`,
    )
    .bind(id, hostHash, nextHash, inviteLifetime)
    .first<{ id: string }>();
}

export function findOrganizerExchange(db: ApiEnv["DB"], id: string, hostHash: string) {
  return db
    .prepare(
      `SELECT ${fields} FROM exchanges WHERE id = ?1 AND host_token_hash = ?2 AND host_expires_at > unixepoch()`,
    )
    .bind(id, hostHash)
    .first<Exchange>();
}

export function joinOpenExchange(
  db: ApiEnv["DB"],
  exchangeId: string,
  inviteHash: string,
  guest: Omit<Participant, "status"> & { wishlist: string | null; tokenHash: string },
  limit: number,
) {
  // Check that the exchange is open in the same write as the insert.
  return db
    .prepare(
      `INSERT INTO participants (exchange_id,id,name,wishlist,token_hash,token_expires_at)
     SELECT id, ?2, ?3, ?4, ?5, unixepoch() + ?8 FROM exchanges
      WHERE id = ?1 AND status = 'open' AND invite_token_hash = ?6 AND invite_expires_at > unixepoch()
        AND (SELECT count(*) FROM participants WHERE exchange_id = ?1) < ?7
     RETURNING id`,
    )
    .bind(
      exchangeId,
      guest.id,
      guest.name,
      guest.wishlist,
      guest.tokenHash,
      inviteHash,
      limit,
      privateLinkLifetime,
    )
    .first<{ id: string }>();
}

export async function listParticipants(db: ApiEnv["DB"], exchangeId: string) {
  const { results } = await db
    .prepare(
      `SELECT id, name, status FROM participants WHERE exchange_id = ?1
      ORDER BY name COLLATE NOCASE, id`,
    )
    .bind(exchangeId)
    .all<Participant>();
  return results;
}

export function findReveal(db: ApiEnv["DB"], exchangeId: string, participantHash: string) {
  return db
    .prepare(
      `SELECT giver.name, giver.status, exchange.status AS exchange_status,
            recipient.name AS recipient_name, recipient.wishlist
       FROM participants giver
       JOIN exchanges exchange ON exchange.id = giver.exchange_id
       LEFT JOIN participants recipient
         ON recipient.exchange_id = giver.exchange_id
        AND giver.status = 'approved'
        AND recipient.id = json_extract(exchange.assignments, '$."' || giver.id || '"')
      WHERE giver.exchange_id = ?1 AND giver.token_hash = ?2 AND giver.token_expires_at > unixepoch()`,
    )
    .bind(exchangeId, participantHash)
    .first<{
      name: string;
      status: RosterStatus;
      exchange_status: Exchange["status"];
      recipient_name: string | null;
      wishlist: string | null;
    }>();
}

export async function readDrawSnapshot(db: ApiEnv["DB"], exchangeId: string, hostHash: string) {
  // Read the roster and its version consistently without selecting existing assignments.
  const { results } = await db
    .prepare(
      `SELECT exchange.status, exchange.roster_version, participant.id AS participant_id
       FROM exchanges exchange
       LEFT JOIN participants participant
           ON participant.exchange_id = exchange.id AND participant.status = 'approved'
      WHERE exchange.id = ?1 AND exchange.host_token_hash = ?2 AND exchange.host_expires_at > unixepoch()
      ORDER BY participant.id`,
    )
    .bind(exchangeId, hostHash)
    .all<{ status: Exchange["status"]; roster_version: number; participant_id: string | null }>();
  const head = results[0];
  if (!head) return null;
  return {
    status: head.status,
    version: head.roster_version,
    participantIds: results.flatMap((row) => (row.participant_id ? [row.participant_id] : [])),
  };
}

export function saveDraw(
  db: ApiEnv["DB"],
  exchangeId: string,
  hostHash: string,
  snapshot: { version: number; assignments: string },
) {
  // Compare-and-swap on the roster version and state, or let the caller retry.
  return db
    .prepare(
      `UPDATE exchanges SET assignments = ?3, status = 'drawn'
      WHERE id = ?1 AND host_token_hash = ?2 AND host_expires_at > unixepoch() AND status = 'open'
        AND roster_version = ?4
     RETURNING ${fields}`,
    )
    .bind(exchangeId, hostHash, snapshot.assignments, snapshot.version)
    .first<Exchange>();
}

export function updateRoster(
  db: ApiEnv["DB"],
  exchangeId: string,
  hostHash: string,
  participantId: string,
  action: "approve" | "remove",
) {
  const mutation =
    action === "approve"
      ? "UPDATE participants SET status = 'approved'"
      : "DELETE FROM participants";
  return db
    .prepare(
      `${mutation} WHERE exchange_id = ?1 AND id = ?2
      AND EXISTS (SELECT 1 FROM exchanges WHERE id = ?1 AND host_token_hash = ?3 AND host_expires_at > unixepoch() AND status = 'open')
      RETURNING id`,
    )
    .bind(exchangeId, participantId, hostHash)
    .first<{ id: string }>();
}

export function replaceOrganizerCredential(
  db: ApiEnv["DB"],
  id: string,
  currentHash: string,
  nextHash: string,
) {
  return db
    .prepare(
      `UPDATE exchanges SET host_token_hash = ?3, host_expires_at = unixepoch() + ?4
      WHERE id = ?1 AND host_token_hash = ?2 AND host_expires_at > unixepoch()
      RETURNING id`,
    )
    .bind(id, currentHash, nextHash, privateLinkLifetime)
    .first<{ id: string }>();
}

export function findParticipantCredential(db: ApiEnv["DB"], id: string, tokenHash: string) {
  return db
    .prepare(
      `SELECT id FROM participants
      WHERE exchange_id = ?1 AND token_hash = ?2 AND token_expires_at > unixepoch()`,
    )
    .bind(id, tokenHash)
    .first<{ id: string }>();
}

export function replaceParticipantCredential(
  db: ApiEnv["DB"],
  id: string,
  currentHash: string,
  nextHash: string,
) {
  return db
    .prepare(
      `UPDATE participants SET token_hash = ?3, token_expires_at = unixepoch() + ?4
      WHERE exchange_id = ?1 AND token_hash = ?2 AND token_expires_at > unixepoch()
      RETURNING id`,
    )
    .bind(id, currentHash, nextHash, privateLinkLifetime)
    .first<{ id: string }>();
}

export function deleteExchange(db: ApiEnv["DB"], id: string, hostHash: string) {
  return db
    .prepare(
      `DELETE FROM exchanges
      WHERE id = ?1 AND host_token_hash = ?2 AND host_expires_at > unixepoch()
      RETURNING id`,
    )
    .bind(id, hostHash)
    .first<{ id: string }>();
}
