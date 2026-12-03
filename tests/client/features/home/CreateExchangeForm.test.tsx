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
  const { render, cleanup, fireEvent } = await import("@testing-library/react");
  const { App } = await import("../../../../src/client/app/App");
  let scrolled = 0;
  try {
    const screen = render(<App />);
    const formHeading = screen.getByRole("heading", { name: "Start an exchange" });
    const input = screen.getByLabelText("Exchange name");
    formHeading.scrollIntoView = () => {};
    input.scrollIntoView = ({ block }: ScrollIntoViewOptions = {}) => {
      assert.equal(block, "start");
      scrolled++;
    };
    input.getBoundingClientRect = () => win.DOMRect.fromRect({ y: 410, height: 48 });
    fireEvent.click(screen.getByRole("link", { name: "Start an exchange" }));
    assert.ok(
      document.activeElement === formHeading,
      "form heading gets focus without opening the keyboard",
    );
    input.focus();
    const nextFrame = () =>
      new Promise<void>((resolve) => win.requestAnimationFrame(() => resolve()));
    viewport.dispatchEvent(new win.Event("resize"));
    await nextFrame();
    assert.equal(scrolled, 0, "visible input does not jump");
    viewport.height = 350;
    viewport.dispatchEvent(new win.Event("resize"));
    await nextFrame();
    assert.equal(scrolled, 1, "covered field moves above the keyboard");
    const style = win.document.documentElement.style;
    assert.equal(style.getPropertyValue("--visual-keyboard-inset"), "350px");
    input.blur();
    await nextFrame();
    assert.equal(
      style.getPropertyValue("--visual-keyboard-inset"),
      "",
      "blur restores ordinary scroll space",
    );
  } finally {
    cleanup();
    win.close();
  }
});

test("mobile form advances fields even when the embedded viewport never reports the keyboard", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://exchange.example/",
    pretendToBeVisual: true,
  });
  const win = dom.window;
  Object.defineProperty(win, "matchMedia", { value: () => ({ matches: true }) });
  const viewport = Object.assign(new win.EventTarget(), { height: 768, offsetTop: 0, scale: 1 });
  Object.defineProperty(win, "visualViewport", { value: viewport });
  Object.defineProperty(win.document.documentElement, "clientHeight", { value: 768 });
  Object.assign(globalThis, {
    window: win,
    document: win.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { render, cleanup, fireEvent } = await import("@testing-library/react");
  const { App } = await import("../../../../src/client/app/App");
  const anchored: string[] = [];
  try {
    const screen = render(<App />);
    const title = screen.getByLabelText("Exchange name") as HTMLInputElement;
    const budget = screen.getByLabelText(/Budget/) as HTMLInputElement;
    const date = screen.getByLabelText(/Gift date/) as HTMLInputElement;
    for (const input of [title, budget, date]) {
      input.scrollIntoView = ({ block }: ScrollIntoViewOptions = {}) => {
        assert.equal(block, "start");
        anchored.push(input.name);
      };
    }
    const nextFrame = () =>
      new Promise<void>((resolve) => win.requestAnimationFrame(() => resolve()));
    title.focus();
    fireEvent.change(title, { target: { value: "Family Chanukah" } });
    await nextFrame();
    assert.deepEqual(
      anchored,
      ["title"],
      "touch fallback anchors the field without viewport resize",
    );
    assert.equal(title.getAttribute("enterkeyhint"), "next");
    fireEvent.keyDown(title, { key: "Enter" });
    await nextFrame();
    assert.ok(win.document.activeElement === budget, "keyboard Next advances without submitting");
    fireEvent.click(screen.getByRole("button", { name: "Next: gift date" }));
    await nextFrame();
    assert.ok(win.document.activeElement === date);
    assert.deepEqual(anchored, ["title", "budget", "date"]);
    viewport.dispatchEvent(new win.Event("resize"));
    await nextFrame();
    assert.equal(anchored.length, 3, "unchanged viewport events do not steal scroll");
    fireEvent.click(screen.getByRole("button", { name: "Done editing" }));
    assert.ok(
      win.document.activeElement === screen.getByRole("button", { name: "Create exchange" }),
    );
    assert.equal(title.value, "Family Chanukah");
  } finally {
    cleanup();
    win.close();
  }
});
