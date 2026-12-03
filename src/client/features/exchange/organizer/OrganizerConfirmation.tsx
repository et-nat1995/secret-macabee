import React from "react";

export type Confirmation =
  | { action: "draw" | "rotate" | "delete" }
  | { action: "remove"; id: string; name: string };

export function confirmationDetails(confirm: Confirmation | null) {
  return confirm
    ? confirm.action === "draw"
      ? {
          text: "Drawing closes sign-ups. Only approved guests will receive assignments.",
          button: "Confirm draw",
        }
      : confirm.action === "remove"
        ? {
            text: `Remove ${confirm.name}? Their private link will stop working.`,
            button: "Confirm removal",
          }
        : confirm.action === "rotate"
          ? {
              text: "Your current organizer link will stop working. Save the new one before you leave.",
              button: "Confirm organizer link replacement",
            }
          : {
              text: "Permanently delete this exchange, its guest list, and all assignments? All links will stop working.",
              button: "Confirm deletion",
            }
    : null;
}

export function ConfirmActions({
  text,
  button,
  busy,
  onConfirm,
  onCancel,
}: {
  text: string;
  button: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="notice confirm-actions">
      <p>{text}</p>
      <div className="section-row">
        <button className="button" disabled={busy} onClick={onConfirm}>
          {button}
        </button>
        <button className="secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
