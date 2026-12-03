import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { rateLimitRequest } from "../../src/server/rate-limit.ts";

const start = Date.parse("2026-12-01T07:00:00.000Z");
const exchangeA = "11111111-1111-4111-8111-111111111111";
const exchangeB = "22222222-2222-4222-8222-222222222222";

function fixture() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../../db/004_rate_limits.sql", import.meta.url), "utf8"));
  const DB = {
    prepare(query) {
      const statement = db.prepare(query);
      return {
        bind(...args) {
          return {
            async all() {
              return { results: statement.all(...args) };
            },
            async first() {
              return statement.get(...args) ?? null;
            },
            async run() {
              return { meta: statement.run(...args) };
            },
          };
        },
      };
    },
  };
  return {
    close: () => db.close(),
    check(kind, exchangeId, now = start, spoofedIp = "192.0.2.1") {
      const request = new Request("https://example.test/api/exchanges", {
        headers: {
          "x-forwarded-for": spoofedIp,
          "cf-connecting-ip": spoofedIp,
          authorization: "Bearer abc",
        },
      });
      return rateLimitRequest(request, { DB }, { kind, exchangeId }, now);
    },
  };
}

test("a burst on one exchange does not impede another and expires at the minute boundary", async () => {
  const { close, check } = fixture();
  try {
    const admitted = await Promise.all(
      Array.from({ length: 31 }, (_, i) =>
        check("join", exchangeA, start + 11_500, `192.0.2.${i}`),
      ),
    );
    assert.equal(admitted.filter((response) => response === null).length, 30);
    const limited = admitted.find(Boolean);
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get("Retry-After"), "49");
    assert.equal(limited.headers.get("Cache-Control"), "private, no-store");
    assert.equal(typeof (await limited.json()).error.message, "string");
    assert.equal(await check("join", exchangeB, start + 11_500), null);
    assert.equal(await check("join", exchangeA, start + 60_000), null);
  } finally {
    close();
  }
});

test("spread-out invite traffic still exhausts the sitewide join budget", async () => {
  const { close, check } = fixture();
  try {
    const replies = await Promise.all(
      Array.from({ length: 301 }, (_, index) => {
        const id = `12345678-1234-4123-8123-${String(index).padStart(12, "0")}`;
        return check("join", id, start + 1_000, `198.51.100.${index % 256}`);
      }),
    );
    assert.equal(replies.filter((response) => response === null).length, 300);
    const rejected = replies.find(Boolean);
    assert.equal(rejected.status, 429);
    assert.equal(rejected.headers.get("Retry-After"), "59");
    assert.equal(await check("read", exchangeB, start + 1_000), null);
  } finally {
    close();
  }
});

test("creation has independent short and long sitewide windows", async () => {
  const { close, check } = fixture();
  try {
    for (let window = 0; window < 4; window++) {
      const now = start + window * 60_000 + 1_000;
      const replies = await Promise.all(
        Array.from({ length: 30 }, () => check("create", undefined, now)),
      );
      assert.ok(replies.every((response) => response === null));
      const extra = await check("create", undefined, now);
      assert.equal(extra.status, 429);
      assert.equal(extra.headers.get("Retry-After"), window === 3 ? "3419" : "59");
    }
    const later = await check("create", undefined, start + 5 * 60_000);
    assert.equal(later.status, 429);
    assert.equal(later.headers.get("Retry-After"), "3300");
    assert.equal(await check("create", undefined, start + 60 * 60_000), null);
  } finally {
    close();
  }
});
