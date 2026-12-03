import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { JSDOM } from "jsdom";

test("opening the create form does not start the keyboard; a covered input scrolls into view", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://exchange.example/",
    pretendToBeVisual: true,
  });
  const win = dom.window;
  const viewport = Object.assign(new win.EventTarget(), {
    height: 700,
    offsetTop: 0,
    scale: 1,
  });
  Object.defineProperty(win, "visualViewport", { value: viewport });
  Object.defineProperty(win.document.documentElement, "clientHeight", { value: 700 });
  Object.assign(globalThis, {
    window: win,
    document: win.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { render, cleanup, screen, fireEvent } = await import("@testing-library/react");
  const { App } = await import("../../../../src/client/app/App");
  let scrolled = 0;
  try {
    render(<App />);
    const formHeading = screen.getByRole("heading", { name: "Start an exchange" });
    const input = screen.getByLabelText("Exchange name");
    formHeading.scrollIntoView = () => {};
    input.scrollIntoView = ({ block }: ScrollIntoViewOptions = {}) => {
      assert.equal(block, "center");
      scrolled++;
    };
    input.getBoundingClientRect = () => win.DOMRect.fromRect({ y: 410, height: 48 });
    fireEvent.click(screen.getByRole("link", { name: "Start an exchange" }));
    assert.ok(document.activeElement === formHeading, "form heading gets focus without opening the keyboard");
    input.focus();
    const nextFrame = () => new Promise<void>((resolve) => win.requestAnimationFrame(() => resolve()));
    viewport.dispatchEvent(new win.Event("resize"));
    await nextFrame();
    assert.equal(scrolled, 0, "visible input does not jump");
    viewport.height = 350;
    viewport.dispatchEvent(new win.Event("resize"));
    await nextFrame();
    assert.equal(scrolled, 1, "covered field moves above the keyboard");
  } finally {
    cleanup();
    win.close();
  }
});
