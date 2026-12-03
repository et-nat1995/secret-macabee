export function usesTouchKeyboard(win: Window) {
  return win.matchMedia?.("(hover: none) and (pointer: coarse)").matches ?? false;
}

/** Keep the edit surface scrollable without recentering it when the user scrolls. */
export function keepFocusedFieldVisible(win: Window) {
  const viewport = win.visualViewport;
  const doc = win.document;
  const root = doc.documentElement;
  let frame: number | undefined;
  let previous: HTMLElement | null = null;
  let previousInset = 0;

  const revealField = () => {
    if (frame !== undefined) win.cancelAnimationFrame(frame);
    frame = win.requestAnimationFrame(() => {
      frame = undefined;
      const active = doc.activeElement as HTMLElement | null;
      const field = active?.matches(
        "form :is(input:not([type=hidden]), textarea):not([readonly], [disabled])",
      )
        ? active
        : null;
      const zoomed = viewport !== undefined && viewport !== null && viewport.scale !== 1;
      const shrink = !zoomed && viewport ? Math.round(root.clientHeight - viewport.height) : 0;
      const inset = field && shrink >= 96 ? shrink : 0;
      if (inset !== previousInset) {
        if (inset) root.style.setProperty("--visual-keyboard-inset", `${inset}px`);
        else root.style.removeProperty("--visual-keyboard-inset");
      }

      if (field && !zoomed && (field !== previous || inset !== previousInset)) {
        const { top, bottom } = field.getBoundingClientRect();
        const covered =
          viewport &&
          inset > 0 &&
          (top < viewport.offsetTop + 12 || bottom > viewport.offsetTop + viewport.height - 40);
        // Embedded web views can report only the layout viewport. On touch, anchor each newly
        // focused field once; subsequent viewport events must not undo the user's scrolling.
        const unreportedKeyboard = !inset && field !== previous && usesTouchKeyboard(win);
        if (covered || unreportedKeyboard) {
          field.scrollIntoView?.({ block: "start", inline: "nearest", behavior: "instant" });
        }
      }
      previous = field;
      previousInset = inset;
    });
  };

  viewport?.addEventListener("resize", revealField);
  doc.addEventListener("focusin", revealField);
  doc.addEventListener("focusout", revealField);
  return () => {
    viewport?.removeEventListener("resize", revealField);
    doc.removeEventListener("focusin", revealField);
    doc.removeEventListener("focusout", revealField);
    if (frame !== undefined) win.cancelAnimationFrame(frame);
    root.style.removeProperty("--visual-keyboard-inset");
  };
}
