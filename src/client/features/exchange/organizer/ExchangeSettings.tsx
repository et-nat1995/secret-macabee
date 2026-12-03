import React from "react";
import { ConfirmActions, confirmationDetails } from "./OrganizerConfirmation";
import type { Confirmation } from "./OrganizerConfirmation";

export function ExchangeSettings({
  busy,
  confirm,
  onRequest,
  onConfirm,
  onCancel,
}: {
  busy: boolean;
  confirm: Confirmation | null;
  onRequest: (action: Confirmation) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const confirmationCopy = confirmationDetails(confirm);
  return (
    <div className="link-section">
      <h2>Exchange settings</h2>
      {confirm &&
      (confirm.action === "rotate" || confirm.action === "delete") &&
      confirmationCopy ? (
        <ConfirmActions
          {...confirmationCopy}
          busy={busy}
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      ) : (
        <div className="control-actions">
          <button
            className="secondary"
            disabled={busy}
            onClick={() => onRequest({ action: "rotate" })}
          >
            Replace organizer link
          </button>
          <button
            className="secondary danger"
            disabled={busy}
            onClick={() => onRequest({ action: "delete" })}
          >
            Delete exchange
          </button>
        </div>
      )}
    </div>
  );
}
