import assert from "node:assert/strict";
import test from "node:test";
import { exchangeLink, readRoute } from "../../../../src/client/features/exchange/links";

test("a reveal link round-trips its secret only through the URL fragment", () => {
  const location = new URL("https://example.test/?ignore=this#old");
  const route = { view: "reveal", id: "family-party", token: "guest-secret" } as const;
  const url = new URL(exchangeLink(route, location));
  assert.equal(url.origin, location.origin);
  assert.equal(url.search, "");
  assert.equal(url.pathname, "/");
  assert.deepEqual(readRoute(url.hash), route);
});

test("an invite never accepts a secret and organizer or reveal links require one", () => {
  assert.deepEqual(readRoute("#join=family-party"), { view: "join", id: "family-party" });
  for (const hash of ["#join=family-party.secret", "#organize=family-party", "#reveal=family-party"]) {
    assert.deepEqual(readRoute(hash), { view: "invalid" }, hash);
  }
});
