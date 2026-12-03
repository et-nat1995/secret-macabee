/** Let native scrolling handle ordinary focus, but rescue fields covered by a mobile keyboard. */
export function keepFocusedFieldVisible(win: Window) {
  const viewport = win.visualViewport;
  if (!viewport) return;
  const doc = win.document;
  let frame: number | undefined;

  const revealField = () => {
    if (frame !== undefined) win.cancelAnimationFrame(frame);
    frame = win.requestAnimationFrame(() => {
      frame = undefined;
      const keyboardOpen = doc.documentElement.clientHeight - viewport.height >= 100;
      if (viewport.scale !== 1 || !keyboardOpen) return;
      const field = doc.activeElement as HTMLElement | null;
      if (!field?.matches("form :is(input, textarea):not([readonly], [disabled])")) return;

      const { top, bottom } = field.getBoundingClientRect();
      const visibleTop = viewport.offsetTop + 12;
      const visibleBottom = viewport.offsetTop + viewport.height - 12;
      if (top < visibleTop || bottom > visibleBottom) {
        field.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      }
    });
  };

  viewport.addEventListener("resize", revealField);
  doc.addEventListener("focusin", revealField);
  return () => {
    viewport.removeEventListener("resize", revealField);
    doc.removeEventListener("focusin", revealField);
    if (frame !== undefined) win.cancelAnimationFrame(frame);
  };
}
