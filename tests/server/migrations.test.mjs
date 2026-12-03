import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { migrateLocal } from "../../scripts/migrations.mjs";
import { sqliteD1 } from "../../scripts/sqlite-d1.mjs";
import { handleApi } from "../../src/server/api.ts";
import { hash } from "../../src/server/exchange/credentials.ts";

test("upgrading keeps existing matches and grants old private links a migration grace period", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(await readFile(new URL("../../db/001_initial.sql", import.meta.url), "utf8"));
    const drawn = crypto.randomUUID();
    const open = crypto.randomUUID();
    const host = "a".repeat(64);
    const guest = "b".repeat(64);
    const archivedTarget = crypto.randomUUID();
    const guestId = crypto.randomUUID();
    const openGuest = crypto.randomUUID();
    const makeExchange = db.prepare(
      "INSERT INTO exchanges (id,title,host_token_hash) VALUES (?,?,?)",
    );
    makeExchange.run(drawn, "Drawn before upgrade", await hash(host));
    makeExchange.run(open, "Open before upgrade", await hash("d".repeat(64)));
    const makeGuest = db.prepare(
      "INSERT INTO participants (id,exchange_id,name,wishlist,token_hash) VALUES (?,?,?,?,?)",
    );
    makeGuest.run(guestId, drawn, "Avi", null, await hash(guest));
    makeGuest.run(archivedTarget, drawn, "Leah", "A book", await hash("c".repeat(64)));
    makeGuest.run(openGuest, open, "Sam", null, await hash("e".repeat(64)));
    db.prepare("UPDATE exchanges SET status = 'drawn', assignments = ? WHERE id = ?").run(
      JSON.stringify({ [guestId]: archivedTarget, [archivedTarget]: guestId }),
      drawn,
    );

    await migrateLocal(db);
    await migrateLocal(db);
    assert.equal(
      db.prepare("SELECT status FROM participants WHERE id = ?").get(openGuest).status,
      "pending",
    );
    assert.ok(
      db
        .prepare("SELECT host_expires_at > unixepoch() AS valid FROM exchanges WHERE id = ?")
        .get(drawn).valid,
    );

    const env = { DB: sqliteD1(db) };
    const read = (id, endpoint, token) =>
      handleApi(
        new Request("https://example.test/api/exchanges/" + id + endpoint, {
          headers: token ? { authorization: "Bearer " + token } : undefined,
        }),
        env,
      );
    const revealed = await read(drawn, "/reveal", guest);
    assert.equal(revealed.status, 200);
    assert.deepEqual((await revealed.json()).recipient, { name: "Leah", wishlist: "A book" });
    assert.equal((await read(drawn, "/manage", host)).status, 200);
    assert.equal((await read(open, "")).status, 401);
  } finally {
    db.close();
  }
});
