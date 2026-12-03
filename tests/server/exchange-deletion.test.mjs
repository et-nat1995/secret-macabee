import assert from "node:assert/strict";
import test from "node:test";
import { exchangeFixture } from "./fixtures/exchange.mjs";

test("only the organizer can delete an exchange and its assignments and participant data", async () => {
  const f = await exchangeFixture();
  try {
    const invite = (await f.post("/invite", {})).data.inviteToken;
    const tokens = [];
    for (const name of ["Avi", "Leah"]) {
      const guest = await f.post("/participants", { name, wishlist: "Test wish list" }, invite);
      tokens.push(guest.data.participantToken);
    }
    const roster = (await f.get("/manage", f.hostToken)).data.participants;
    for (const guest of roster) {
      await f.post("/roster", { participantId: guest.id, action: "approve" });
    }
    assert.equal((await f.post("/draw", {})).status, 200);
    assert.equal((await f.post("/delete", {}, tokens[0])).status, 403);
    assert.equal(f.db.prepare("SELECT COUNT(*) AS count FROM participants").get().count, 2);
    assert.deepEqual(await f.post("/delete", {}), { status: 200, data: { deleted: true } });
    assert.equal(f.db.prepare("SELECT COUNT(*) AS count FROM participants").get().count, 0);
    assert.equal(f.db.prepare("SELECT COUNT(*) AS count FROM exchanges").get().count, 0);
    assert.equal((await f.get("/reveal", tokens[0])).status, 403);
  } finally {
    f.db.close();
  }
});
