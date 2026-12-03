import { DatabaseSync } from "node:sqlite";
import { migrateLocal } from "../../../scripts/migrations.mjs";
import { sqliteD1 } from "../../../scripts/sqlite-d1.mjs";
import { handleApi } from "../../../src/server/api.ts";

export async function exchangeFixture() {
  const db = new DatabaseSync(":memory:");
  await migrateLocal(db);
  const env = { DB: sqliteD1(db) };
  const origin = "https://exchange.test";
  const base = "/api/exchanges";
  async function request(path, { token, data, method = data ? "POST" : "GET" } = {}) {
    const headers = new Headers();
    if (token) headers.set("authorization", "Bearer " + token);
    if (data) headers.set("content-type", "application/json");
    const response = await handleApi(
      new Request(origin + base + path, {
        method,
        headers,
        body: data && JSON.stringify(data),
      }),
      env,
    );
    return { status: response.status, data: await response.json() };
  }
  const {
    data: { exchange, hostToken },
  } = await request("", { data: { title: "Private family exchange" } });
  const path = "/" + exchange.id;
  const get = (endpoint = "", token) => request(path + endpoint, { token });
  const post = (endpoint, data, token = hostToken) => request(path + endpoint, { data, token });
  return { db, exchange, hostToken, get, post, request };
}
