import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { JSDOM } from "jsdom";

test("an organizer creates an exchange, confirms the draw, and never sees assignments", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://exchange.example/",
  });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    FormData: dom.window.FormData,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { render, screen, fireEvent, cleanup } = await import("@testing-library/react");
  const { App } = await import("../../../../../src/client/app/App");
  const exchange = { id: "demo", title: "Candle night", budget: "25", date: null, status: "open" };
  const participants = [{ id: "a", name: "Ari" }, { id: "b", name: "Leah" }];
  const originalFetch = globalThis.fetch;
  let draws = 0;
  globalThis.fetch = async (path, init) => {
    const request = new Headers(init?.headers);
    if (path === "/api/exchanges") {
      assert.equal(init?.method, "POST");
      assert.deepEqual(JSON.parse(String(init?.body)), { title: "Candle night" });
      return Response.json({ exchange, hostToken: "host-secret" });
    }
    assert.equal(request.get("authorization"), "Bearer host-secret");
    if (path === "/api/exchanges/demo/manage") return Response.json({ exchange, participants });
    if (path === "/api/exchanges/demo/draw") {
      assert.equal(init?.method, "POST");
      draws++;
      return Response.json({ exchange: { ...exchange, status: "drawn" } });
    }
    throw new Error("Unexpected request: " + path);
  };
  try {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Exchange name"), { target: { value: exchange.title } });
    fireEvent.click(screen.getByRole("button", { name: "Create exchange" }));
    await screen.findByRole("heading", { name: exchange.title });
    assert.equal(dom.window.location.hash, "#organize=demo.host-secret");
    assert.equal(screen.getByRole<HTMLInputElement>("textbox", { name: "Join link" }).value,
      "https://exchange.example/#join=demo");
    fireEvent.click(screen.getByRole("button", { name: "Draw names" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    assert.equal(draws, 0);
    fireEvent.click(screen.getByRole("button", { name: "Draw names" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm draw" }));
    await screen.findByText(/you can’t see their assignments here/i);
    assert.equal(draws, 1);
    assert.equal(screen.queryByRole("textbox", { name: "Join link" }), null);
  } finally {
    cleanup();
    globalThis.fetch = originalFetch;
    dom.window.close();
  }
});
