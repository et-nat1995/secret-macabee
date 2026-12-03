import assert from "node:assert/strict";
import test from "node:test";
import { exchangeFixture } from "./fixtures/exchange.mjs";

test("invite is required for metadata and enrollment, and replacing it disables the old invite", async () => {
  const f = await exchangeFixture();
  try {
    assert.equal((await f.get()).status, 401);
    const first = (await f.post("/invite", {})).data.inviteToken;
    assert.equal((await f.get("", first)).data.exchange.title, "Private family exchange");
    const second = (await f.post("/invite", {})).data.inviteToken;
    assert.notEqual(second, first);
    assert.equal((await f.get("", first)).status, 403);
    assert.equal((await f.post("/participants", { name: "Avi" }, first)).status, 403);
    assert.equal((await f.post("/participants", { name: "Avi" }, second)).status, 201);
  } finally {
    f.db.close();
  }
});

test("only approved guests enter the draw, and organizers can remove an entry before drawing", async () => {
  const f = await exchangeFixture();
  try {
    const invite = (await f.post("/invite", {})).data.inviteToken;
    const join = async (name) =>
      (await f.post("/participants", { name }, invite)).data.participantToken;
    const first = await join("Avi");
    const second = await join("Leah");
    const pending = await join("Miriam");
    const removed = await join("Sam");
    assert.equal((await f.get("/reveal", first)).data.participant.status, "pending");
    const roster = (await f.get("/manage", f.hostToken)).data.participants;
    assert.ok(roster.every((p) => p.status === "pending"));
    const rosterAction = (name, action, token = f.hostToken) =>
      f.post(
        "/roster",
        {
          participantId: roster.find((p) => p.name === name).id,
          action,
        },
        token,
      );
    assert.equal((await rosterAction("Avi", "approve", first)).status, 403);
    assert.equal((await f.post("/draw", {})).status, 409);
    assert.equal((await rosterAction("Avi", "approve")).status, 200);
    assert.equal((await rosterAction("Leah", "approve")).status, 200);
    assert.equal((await rosterAction("Sam", "remove")).status, 200);
    assert.equal((await f.get("/reveal", removed)).status, 403);
    assert.equal((await f.post("/draw", {})).status, 200);
    assert.equal((await f.get("/reveal", first)).data.recipient.name, "Leah");
    assert.equal((await f.get("/reveal", second)).data.recipient.name, "Avi");
    assert.equal((await f.get("/reveal", pending)).data.recipient, null);
    assert.equal((await rosterAction("Miriam", "approve")).status, 409);
  } finally {
    f.db.close();
  }
});
