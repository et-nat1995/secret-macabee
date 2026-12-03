import assert from "node:assert/strict";
import { test } from "node:test";
import { createSiteWorker } from "../src/site.ts";

test("serves an accessible React shell and first-party assets without exposing link fragments", async () => {
  const site = createSiteWorker(
    { javascript: 'console.log("mounted")', css: "body { color: navy }" },
    async () => new Response(null, { status: 204 }),
  );
  const page = await site.fetch(new Request("https://example.test/#reveal=local-secret"), {});
  assert.equal(page.status, 200);
  assert.equal(page.headers.get("referrer-policy"), "no-referrer");
  assert.match(page.headers.get("content-security-policy") ?? "", /script-src 'self'/);
  const html = await page.text();
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<div id="root">/);
  assert.match(html, /<title>Secret Maccabee \| Chanukah Gift Exchange<\/title>/);
  assert.doesNotMatch(html, /local-secret/);
  const asset = await site.fetch(
    new Request("https://example.test/app.js", { method: "HEAD" }),
    {},
  );
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get("content-type") ?? "", /javascript/);
  assert.equal(await asset.text(), "");
});
