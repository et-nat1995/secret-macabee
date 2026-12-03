import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { JSDOM } from "jsdom";

test("a guest joins, gets a private link, and sees only their recipient after the draw", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://exchange.example/#join=demo",
  });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    HTMLElement: dom.window.HTMLElement,
    FormData: dom.window.FormData,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { render, cleanup, screen, fireEvent } =
    await import("@testing-library/react");
  const { App } = await import("../../../src/client/app/App");
  const exchange = {
    id: "demo",
    title: "Family candle night",
    budget: "30",
    date: null,
    status: "open",
  };
  const originalFetch = globalThis.fetch;
  let drawn = false;
  let joins = 0;
  globalThis.fetch = async (path, init) => {
    if (path === "/api/exchanges/demo") return Response.json({ exchange });
    if (path === "/api/exchanges/demo/participants") {
      assert.equal(init?.method, "POST");
      assert.deepEqual(JSON.parse(String(init?.body)), {
        name: "Ari",
        wishlist: "A wool hat",
      });
      joins++;
      return Response.json({ participantToken: "only-ari" });
    }
    if (path === "/api/exchanges/demo/reveal") {
      assert.equal(
        new Headers(init?.headers).get("Authorization"),
        "Bearer only-ari",
      );
      return Response.json({
        participant: { name: "Ari" },
        recipient: drawn ? { name: "Leah", wishlist: "A puzzle" } : null,
      });
    }
    throw new Error("Unexpected request: " + path);
  };
  try {
    render(<App />);
    await screen.findByRole("heading", { name: exchange.title });
    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: "Ari" },
    });
    fireEvent.change(screen.getByLabelText(/wish list/i), {
      target: { value: "A wool hat" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Join exchange" }));
    await screen.findByText(/drawn yet/i);
    assert.equal(joins, 1);
    assert.equal(dom.window.location.search, "");
    assert.equal(dom.window.location.hash, "#reveal=demo.only-ari");
    assert.ok(screen.getByRole("button", { name: "Copy private link" }));
    assert.equal(screen.queryByText("Leah"), null);
    drawn = true;
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    await screen.findByRole("heading", { name: "Leah" });
    assert.ok(screen.getByText("A puzzle"));
  } finally {
    cleanup();
    globalThis.fetch = originalFetch;
    dom.window.close();
  }
});
