import assert from "node:assert/strict";
import test from "node:test";
import { exchangeFixture } from "./fixtures/exchange.mjs";

test("write budgets guard the API and an invalid invite does not consume the join window", async () => {
  const f = await exchangeFixture();
  try {
    const invite = (await f.post("/invite", {})).data.inviteToken;
    const minute = 60_000;
    const reset = (Math.floor(Date.now() / minute) + 1) * minute;
    const setBudget = f.db.prepare(
      "INSERT OR REPLACE INTO rate_limits (bucket, reset_at, hits) VALUES (?, ?, ?)",
    );
    setBudget.run("site:create:minute", reset, 30);
    setBudget.run("site:join:minute", reset, 300);
    assert.equal((await f.request("", { data: { title: "Another exchange" } })).status, 429);
    assert.equal((await f.post("/participants", { name: "Avi" }, "f".repeat(64))).status, 403);
    assert.equal((await f.post("/participants", { name: "Avi" }, invite)).status, 429);
    assert.equal(f.db.prepare("SELECT count(*) AS total FROM participants").get().total, 0);
  } finally {
    f.db.close();
  }
});
