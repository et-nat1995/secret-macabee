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
  const { render, screen, fireEvent, cleanup } =
    await import("@testing-library/react");
  const { App } = await import("../../../../../src/client/app/App");
  const exchange = {
    id: "demo",
    title: "Candle night",
    budget: "25",
    date: null,
    status: "open",
  };
  let participants = [
    { id: "a", name: "Ari", status: "approved" },
    { id: "b", name: "Leah", status: "pending" },
    { id: "c", name: "Uninvited", status: "pending" },
  ];
  const originalFetch = globalThis.fetch;
  let hostToken = "host-secret";
  let rotations = 0;
  let deletions = 0;
  let draws = 0;
  let invites = 0;
  globalThis.fetch = async (path, init) => {
    const request = new Headers(init?.headers);
    if (path === "/api/exchanges") {
      assert.equal(init?.method, "POST");
      assert.deepEqual(JSON.parse(String(init?.body)), {
        title: "Candle night",
      });
      return Response.json({ exchange, hostToken: "host-secret" });
    }
    assert.equal(request.get("authorization"), "Bearer " + hostToken);
    if (path === "/api/exchanges/demo/manage")
      return Response.json({
        exchange: { ...exchange, status: draws ? "drawn" : "open" },
        participants,
      });
    if (path === "/api/exchanges/demo/organizer-link") {
      assert.equal(init?.method, "POST");
      rotations++;
      hostToken = "host-new";
      return Response.json({ hostToken });
    }
    if (path === "/api/exchanges/demo/delete") {
      assert.equal(init?.method, "POST");
      deletions++;
      return Response.json({ deleted: true });
    }
    if (path === "/api/exchanges/demo/invite") {
      assert.equal(init?.method, "POST");
      return Response.json({ inviteToken: "invite-secret-" + ++invites });
    }
    if (path === "/api/exchanges/demo/roster") {
      const { participantId, action } = JSON.parse(String(init?.body));
      if (action === "approve") {
        assert.equal(participantId, "b");
        participants = participants.map((guest) =>
          guest.id === participantId ? { ...guest, status: "approved" } : guest,
        );
      } else {
        assert.equal(action, "remove");
        assert.equal(participantId, "c");
        participants = participants.filter(
          (guest) => guest.id !== participantId,
        );
      }
      return Response.json({});
    }
    if (path === "/api/exchanges/demo/draw") {
      assert.equal(init?.method, "POST");
      draws++;
      return Response.json({ exchange: { ...exchange, status: "drawn" } });
    }
    throw new Error("Unexpected request: " + path);
  };
  try {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Exchange name"), {
      target: { value: exchange.title },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create exchange" }));
    await screen.findByRole("heading", { name: exchange.title });
    assert.equal(dom.window.location.hash, "#organize=demo.host-secret");
    assert.equal(screen.queryByRole("textbox", { name: "Join link" }), null);
    fireEvent.click(
      screen.getByRole("button", { name: "Generate invite link" }),
    );
    assert.equal(
      (
        await screen.findByRole<HTMLInputElement>("textbox", {
          name: "Join link",
        })
      ).value,
      "https://exchange.example/#join=demo.invite-secret-1",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Replace invite link" }),
    );
    await screen.findByDisplayValue(
      "https://exchange.example/#join=demo.invite-secret-2",
    );
    assert.equal(
      (screen.getByRole("button", { name: "Draw names" }) as HTMLButtonElement)
        .disabled,
      true,
    );
    fireEvent.click(screen.getByRole("button", { name: "Approve Leah" }));
    await screen.findByText(/2 approved/i);
    fireEvent.click(screen.getByRole("button", { name: "Remove Uninvited" }));
    await screen
      .findByRole("button", { name: "Confirm removal" })
      .then(fireEvent.click);
    await screen.findByText(/0 pending/i);
    fireEvent.click(screen.getByRole("button", { name: "Draw names" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    assert.equal(draws, 0);
    fireEvent.click(screen.getByRole("button", { name: "Draw names" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm draw" }));
    await screen.findByText(/you can’t see their assignments here/i);
    assert.equal(draws, 1);
    assert.equal(screen.queryByRole("textbox", { name: "Join link" }), null);
    fireEvent.click(
      screen.getByRole("button", { name: "Replace organizer link" }),
    );
    assert.equal(rotations, 0);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Confirm organizer link replacement",
      }),
    );
    await screen.findByDisplayValue(
      "https://exchange.example/#organize=demo.host-new",
    );
    assert.equal(rotations, 1);
    fireEvent.click(screen.getByRole("button", { name: "Delete exchange" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    assert.equal(deletions, 0);
    fireEvent.click(screen.getByRole("button", { name: "Delete exchange" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm deletion" }));
    await screen.findByLabelText("Exchange name");
    assert.equal(dom.window.location.hash, "");
    assert.equal(deletions, 1);
  } finally {
    cleanup();
    globalThis.fetch = originalFetch;
    dom.window.close();
  }
});
