import { mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { migrateLocal } from "./migrations.mjs";
import { brandName } from "../src/brand.ts";
import { sqliteD1 } from "./sqlite-d1.mjs";

await import("./build.mjs");
const { default: worker } = await import("../dist/server/index.js");
await mkdir(".dev", { recursive: true });
const sqlite = new DatabaseSync(".dev/secret-macabee.sqlite");
await migrateLocal(sqlite);
const env = { DB: sqliteD1(sqlite) };
const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 4173);
const server = createServer(async (req, res) => {
  try {
    const method = req.method ?? "GET";
    const url = new URL(req.url ?? "/", "http://" + (req.headers.host ?? host + ":" + port));
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers))
      if (value) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
    let body;
    if (method !== "GET" && method !== "HEAD") {
      const chunks = [];
      let received = 0;
      for await (const chunk of req) {
        received += chunk.length;
        if (received > 32768) {
          res.writeHead(413).end();
          return;
        }
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks);
    }
    const response = await worker.fetch(new Request(url, { method, headers, body }), env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    if (!res.headersSent) res.writeHead(500).end("Local request failed");
    else res.end();
  }
});
server.listen(port, host, () =>
  console.log(brandName + " listening at http://" + host + ":" + port),
);
