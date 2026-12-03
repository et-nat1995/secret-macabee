import assert from "node:assert/strict";
import test from "node:test";
import { exchangeFixture } from "./fixtures/exchange.mjs";

test("organizer and guest links can be independently replaced and the old links stop working", async () => {
  const f = await exchangeFixture();
  try {
    const invite = (await f.post("/invite", {})).data.inviteToken;
    const { participantToken } = (await f.post("/participants", { name: "Avi" }, invite)).data;
    assert.equal((await f.post("/participant-link", {}, f.hostToken)).status, 403);
    assert.equal((await f.post("/organizer-link", {}, participantToken)).status, 403);
    const hostTurns = await Promise.all([
      f.post("/organizer-link", {}),
      f.post("/organizer-link", {}),
    ]);
    assert.deepEqual(hostTurns.map((value) => value.status).sort(), [200, 403]);
    const nextHost = hostTurns.find((value) => value.status === 200).data.hostToken;
    const nextGuest = (await f.post("/participant-link", {}, participantToken)).data
      .participantToken;
    assert.equal((await f.get("/manage", f.hostToken)).status, 403);
    assert.equal((await f.get("/manage", nextHost)).status, 200);
    assert.equal((await f.get("/reveal", participantToken)).status, 403);
    assert.equal((await f.get("/reveal", nextGuest)).data.participant.name, "Avi");
    assert.equal((await f.get("", invite)).status, 200);
  } finally {
    f.db.close();
  }
});

test("expired links cannot read, enroll, rotate, or change the exchange", async () => {
  const f = await exchangeFixture();
  try {
    const invite = (await f.post("/invite", {})).data.inviteToken;
    const guest = (await f.post("/participants", { name: "Avi" }, invite)).data.participantToken;
    f.db.exec(
      "UPDATE exchanges SET host_expires_at = 0, invite_expires_at = 0; UPDATE participants SET token_expires_at = 0;",
    );
    assert.equal((await f.get("", invite)).status, 403);
    assert.equal((await f.post("/participants", { name: "Leah" }, invite)).status, 403);
    assert.equal((await f.get("/manage", f.hostToken)).status, 403);
    assert.equal((await f.get("/reveal", guest)).status, 403);
    assert.equal((await f.post("/organizer-link", {})).status, 403);
    assert.equal((await f.post("/participant-link", {}, guest)).status, 403);
    assert.equal((await f.post("/draw", {})).status, 403);
  } finally {
    f.db.close();
  }
});
