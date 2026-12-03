import React from "react";
import type { Participant } from "../../../../domain/exchange";
import { Icon } from "../../../shared/ui/Icon";
import { ConfirmActions, confirmationDetails } from "./OrganizerConfirmation";
import type { Confirmation } from "./OrganizerConfirmation";

export function GuestRoster({
  participants,
  drawn,
  busy,
  confirm,
  onRefresh,
  onApprove,
  onRequest,
  onConfirm,
  onCancel,
}: {
  participants: Participant[];
  drawn: boolean;
  busy: boolean;
  confirm: Confirmation | null;
  onRefresh: () => void;
  onApprove: (id: string) => void;
  onRequest: (action: Confirmation) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const pending = participants.filter(
    (guest) => guest.status === "pending",
  ).length;
  const approved = participants.filter(
    (guest) => guest.status === "approved",
  ).length;
  const confirmationCopy = confirmationDetails(confirm);
  return (
    <div className="link-section">
      <div className="section-row">
        <h2>Guests ({participants.length})</h2>
        <button
          className="secondary compact"
          disabled={busy}
          onClick={onRefresh}
        >
          Refresh list
        </button>
      </div>
      <p className="muted" role="status">
        {approved} approved · {pending} pending
      </p>
      {participants.length ? (
        <ul className="guest-list">
          {participants.map((guest) => (
            <li key={guest.id}>
              <div className="guest-identity">
                <strong>{guest.name}</strong>
                <span>
                  {guest.status === "approved"
                    ? "Approved"
                    : "Pending approval"}
                </span>
              </div>
              {!drawn && (
                <div className="control-actions">
                  {guest.status === "pending" && (
                    <button
                      className="secondary compact"
                      aria-label={"Approve " + guest.name}
                      disabled={busy}
                      onClick={() => onApprove(guest.id)}
                    >
                      Approve
                    </button>
                  )}
                  <button
                    className="secondary compact"
                    aria-label={"Remove " + guest.name}
                    disabled={busy}
                    onClick={() =>
                      onRequest({
                        action: "remove",
                        id: guest.id,
                        name: guest.name,
                      })
                    }
                  >
                    Remove
                  </button>
                </div>
              )}
              {confirm?.action === "remove" &&
                confirm.id === guest.id &&
                confirmationCopy && (
                  <ConfirmActions
                    {...confirmationCopy}
                    busy={busy}
                    onConfirm={onConfirm}
                    onCancel={onCancel}
                  />
                )}
            </li>
          ))}
        </ul>
      ) : (
        <p>No guests yet. Share the invitation to get started.</p>
      )}
      {drawn ? (
        <p className="notice" role="status">
          Names are drawn. Approved guests can open their saved private links;
          you can’t see their assignments here.
        </p>
      ) : confirm?.action === "draw" && confirmationCopy ? (
        <ConfirmActions
          {...confirmationCopy}
          busy={busy}
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      ) : (
        <>
          <button
            className="button"
            disabled={busy || approved < 2}
            onClick={() => onRequest({ action: "draw" })}
          >
            <Icon type="spark" /> Draw names
          </button>
          <p className="muted">
            You’ll need at least 2 approved guests. Pending guests are not
            included.
          </p>
        </>
      )}
    </div>
  );
}
